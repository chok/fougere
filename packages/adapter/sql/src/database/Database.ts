import type { SourceView } from '@fougere/core';
import type { OnDelete, SchemaView, SetDiff } from '@fougere/schema';
import { sql, type Kysely } from 'kysely';
import { SqlStorage } from '../crud/SqlStorage.js';
import type { Dialect } from '../dialect/Dialect.js';
import { Drift } from '../schema/Drift.js';
import { DatabaseSchema } from '../schema/DatabaseSchema.js';
import { MissingSchema, type Addition } from '../schema/MissingSchema.js';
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

  readSchema(): Promise<DatabaseSchema> {
    return DatabaseSchema.read(this.db);
  }

  /** What it lacks of these entities, read and never written. */
  async missing(view: SourceView): Promise<MissingSchema> {
    const tables = this.tables(view).all;
    const current = await this.readSchema();
    const indexes = tables.some((table) => current.has(table.name)) ? await this.dialect.indexesOf(this.db) : undefined;

    return new MissingSchema(tables, this.dialect, current, indexes);
  }

  /** Creates what it lacks of these entities, and answers what that was. */
  async migrate(view: SourceView): Promise<readonly Addition[]> {
    const missingSchema = await this.missing(view);
    await this.run(missingSchema.statements());

    return missingSchema.all;
  }

  /** The lines a boot refuses on: a table or a column it lacks, a key held as text where the entity stores a uuid. */
  async pending({ entities }: SourceView): Promise<string[]> {
    const { all } = this.tables({ entities });
    const current = await this.readSchema();

    return [...new MissingSchema(all, this.dialect, current).lines(), ...this.untypedUuids(all, current)];
  }

  /** The references its tables keep, `order.customerId`, and what each does when its target goes; a table it lacks is made with its own. */
  async references({ entities }: SourceView): Promise<ReadonlyMap<string, OnDelete>> {
    const kept = await this.dialect.foreignKeysOf(this.db);
    const current = await this.readSchema();
    const tables = this.tables({ entities }).all;

    return new Map([...entities.keys()].flatMap((entity) => {
      const table = tables.find(({ name }) => name === this.tableName(entity));

      return (table?.columns ?? []).flatMap(({ name, field, references }) => {
        const willKeep = references && !current.has(table!.name) ? references.onDelete ?? 'restrict' : undefined;
        const onDelete = kept.get(`${table!.name}.${name}`) ?? willKeep;

        return onDelete ? [[`${entity}.${field}`, onDelete] as const] : [];
      });
    }));
  }

  async drift(view: SourceView): Promise<Drift> {
    return new Drift(this.tables(view).all, await this.readSchema());
  }

  /** What a frozen step does here, `current` being what the database holds. */
  plan(step: SetDiff, view: SourceView, current?: DatabaseSchema): Migration {
    return new Migration(step, this.tables(view), this.dialect, { current, tableName: this.tableName });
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

  private untypedUuids(tables: Tables['all'], current: DatabaseSchema): string[] {
    return tables.flatMap((table) => table.columns.flatMap((column) => {
      const currentType = current.column(table.name, column.name)?.type;
      if (currentType === undefined || currentType === 'uuid' || table.typeOf(column, this.dialect) !== 'uuid') return [];

      return [
        `${table.name}.${column.name} — ${currentType}, where the entity stores a uuid: convert the column, `
        + "or keep the ids it holds with primary({ generate: 'cuid2' })",
      ];
    }));
  }
}
