import type { SourceView } from '@fougere/core';
import type { SchemaView, SetDiff } from '@fougere/schema';
import { sql, type Kysely } from 'kysely';
import { SqlStorage } from '../crud/SqlStorage.js';
import type { Dialect } from '../dialect/Dialect.js';
import { Drift } from '../live/Drift.js';
import { LiveSchema } from '../live/LiveSchema.js';
import { Additions, type Addition } from '../migration/Additions.js';
import { Migration } from '../migration/Migration.js';
import { SqlName } from '../SqlName.js';
import { Tables } from '../table/Tables.js';

/** A database on its engine, its tables under their names: what reads its schema and what writes it. */
export class Database {
  private readonly storages = new WeakMap<SchemaView, Map<string, SqlStorage>>();

  constructor(
    readonly db: Kysely<any>,
    readonly dialect: Dialect,
    /** What an entity's table is called, ex: `order_items`. */
    readonly tableName: (entity: string) => string = SqlName.table,
  ) {}

  tables(view: SourceView): Tables {
    return Tables.of(view, this.tableName);
  }

  /** The storage of an entity, on this connection or on a transaction of it. */
  storageOf(entity: SchemaView, name: string, db = this.db): SqlStorage {
    const byName = this.storages.get(entity) ?? new Map<string, SqlStorage>();
    this.storages.set(entity, byName);
    const storage = byName.get(name) ?? new SqlStorage(this, entity, this.tableName(name));
    byName.set(name, storage);

    return storage.within(db);
  }

  live(): Promise<LiveSchema> {
    return LiveSchema.read(this.db);
  }

  /** What it lacks of these entities, read and never written. */
  async missing(view: SourceView): Promise<Additions> {
    const tables = this.tables(view).all;
    const live = await this.live();
    const indexes = tables.some((table) => live.has(table.name)) ? await this.dialect.indexesOf(this.db) : undefined;

    return new Additions(tables, live, this.dialect, indexes);
  }

  /** Creates what it lacks of these entities, and answers what that was. */
  async migrate(view: SourceView): Promise<readonly Addition[]> {
    const missing = await this.missing(view);
    await this.run(missing.statements());

    return missing.all;
  }

  /** The lines a boot refuses on: a table or a column it lacks, a key held as text where the entity stores a uuid. */
  async pending({ entities }: SourceView): Promise<string[]> {
    const { all } = this.tables({ entities });
    const live = await this.live();

    return [...new Additions(all, live, this.dialect).lines(), ...this.untypedUuids(all, live)];
  }

  async drift(view: SourceView): Promise<Drift> {
    return new Drift(this.tables(view).all, await this.live());
  }

  /** What a frozen step does here, `live` being what the database holds. */
  plan(step: SetDiff, view: SourceView, live?: LiveSchema): Migration {
    return new Migration(step, this.tables(view), this.dialect, { live, tableName: this.tableName });
  }

  /** Runs a step whole, or refuses it. */
  async apply(migration: Migration): Promise<string[]> {
    const statements = migration.statements();
    await this.run(statements);

    return statements;
  }

  private async run(statements: readonly string[]): Promise<void> {
    for (const statement of statements) await sql.raw(statement).execute(this.db);
  }

  private untypedUuids(tables: Tables['all'], live: LiveSchema): string[] {
    return tables.flatMap((table) => table.columns.flatMap((column) => {
      const held = live.column(table.name, column.name)?.type;
      if (held === undefined || held === 'uuid' || table.typeOf(column, this.dialect) !== 'uuid') return [];

      return [
        `${table.name}.${column.name} — ${held}, where the entity stores a uuid: convert the column, `
        + "or keep the ids it holds with primary({ generate: 'cuid2' })",
      ];
    }));
  }
}
