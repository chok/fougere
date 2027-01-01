import { BootError, type SourceView } from '@fougere/core';
import type { OnDelete, SchemaView, SetDiff } from '@fougere/schema';
import { sql, type Kysely } from 'kysely';
import { SqlStorage } from '../crud/SqlStorage.js';
import type { Dialect } from '../dialect/Dialect.js';
import { Drift } from '../schema/Drift.js';
import { DatabaseSchema } from '../schema/DatabaseSchema.js';
import { MissingSchema, type Addition } from '../schema/MissingSchema.js';
import { Migration } from '../migration/Migration.js';
import { Refusal } from '../migration/Refusal.js';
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
    readonly transacts = true,
  ) {}

  tables(view: SourceView): Tables {
    return Tables.fromView(view, this.tableName);
  }

  /** The storage of an entity, on this connection or on a transaction of it. */
  storageOf(entity: SchemaView, name: string, db = this.db): SqlStorage {
    const byName = this.storages.get(entity) ?? new Map<string, SqlStorage>();
    this.storages.set(entity, byName);
    const storage =
      byName.get(name) ?? new SqlStorage(this, entity, this.tableName(name));
    byName.set(name, storage);

    return storage.within(db);
  }

  readSchema(): Promise<DatabaseSchema> {
    return DatabaseSchema.read(this.db, this.dialect);
  }

  /** What it lacks of these entities, read and never written. */
  async missing(view: SourceView): Promise<MissingSchema> {
    const tables = this.tables(view).all;
    const current = await this.readSchema();

    const missing = new MissingSchema(tables, this.dialect, current);
    if (this.dialect.addsRequiredColumns) return missing;
    const remade = [...(await this.rowsWithout(missing))]
      .filter(([, rows]) => rows === 0)
      .map(([{ table }]) => table.name);

    return remade.length === 0
      ? missing
      : new MissingSchema(tables, this.dialect, current.without(remade), [
          ...new Set(remade),
        ]);
  }

  /** What cannot be added: a required column its table has rows for and nothing to put in them, a unique value several rows hold. */
  async refusals(view: SourceView): Promise<Refusal[]> {
    const missing = await this.missing(view);

    return [
      ...(await this.unfilled(missing)),
      ...(await this.sharedValues(missing)),
      ...(await this.unboundable(missing)),
    ];
  }

  /** The texts an index cannot take: something else reads the column, or a row holds a longer one than it may. */
  private async unboundable(missing: MissingSchema): Promise<Refusal[]> {
    const kept = missing
      .unshortenable()
      .map(({ table, column, reason }) => new Refusal(table.name, column.name, reason));
    const long = await Promise.all(
      missing.bounded().map(async ({ table, column, length }) => {
        const row = await this.db
          .selectFrom(table.name)
          .select(({ fn }) => fn.countAll().as('rows_long'))
          .where(this.dialect.textLength(sql.ref(column.name)), '>', length)
          .executeTakeFirstOrThrow();
        const rows = Number(row.rows_long);

        return rows > 0
          ? [Refusal.textTooLong(table.name, column.name, length, rows)]
          : [];
      }),
    );

    return [...kept, ...long.flat()];
  }

  private async unfilled(missing: MissingSchema): Promise<Refusal[]> {
    return [...(await this.rowsWithout(missing))]
      .filter(([, rows]) => rows > 0)
      .map(([{ table, column }, rows]) =>
        Refusal.requiredWithoutValue(table.name, column.name, rows),
      );
  }

  /** The first value several rows hold where one only may, by unique index. */
  private async sharedValues(missing: MissingSchema): Promise<Refusal[]> {
    const shared = await Promise.all(
      missing.contradictable().map(async ({ table, index }) => {
        const columns = [...index.columns];
        const held = columns.reduce(
          (query, column) => query.where(column, 'is not', null),
          this.db.selectFrom(table.name).select(columns),
        );
        const row = await held
          .select(({ fn }) => fn.countAll().as('rows_sharing'))
          .groupBy(columns)
          .having(({ fn }) => fn.countAll(), '>', 1)
          .executeTakeFirst();

        return (
          row &&
          Refusal.valueShared(
            table.name,
            columns.join(' + '),
            columns.map((column) => String(row[column])).join(' + '),
            Number(row.rows_sharing),
          )
        );
      }),
    );

    return shared.filter((refusal) => refusal !== undefined);
  }

  /** Creates what it lacks of these entities, and answers what that was. */
  async migrate(view: SourceView): Promise<readonly Addition[]> {
    const missingSchema = await this.missing(view);
    this.refuse('column-without-value', await this.unfilled(missingSchema));
    this.refuse('unique-value-shared', await this.sharedValues(missingSchema));
    this.refuse('column-type-kept', await this.unboundable(missingSchema));
    await this.run(missingSchema.statements());

    return missingSchema.all;
  }

  /** The lines a boot refuses on: a table or a column it lacks, a key held as text where the entity stores a uuid. */
  async pending({ entities }: SourceView): Promise<string[]> {
    const { all } = this.tables({ entities });
    const current = await this.readSchema();

    return [
      ...new MissingSchema(all, this.dialect, current).lines(),
      ...this.untypedUuids(all, current),
    ];
  }

  /** The references its tables keep, `order.customerId`, and what each does when its target goes; a table it lacks is made with its own. */
  async references({ entities }: SourceView): Promise<ReadonlyMap<string, OnDelete>> {
    const kept = await this.dialect.foreignKeysOf(this.db);
    const current = await this.readSchema();
    const tables = this.tables({ entities }).all;

    return new Map(
      [...entities.keys()].flatMap((entity) => {
        const table = tables.find(({ name }) => name === this.tableName(entity));

        return (table?.columns ?? []).flatMap(({ name, field, references }) => {
          const willKeep =
            references && !current.has(table!.name)
              ? (references.onDelete ?? 'restrict')
              : undefined;
          const onDelete = kept.get(`${table!.name}.${name}`) ?? willKeep;

          return onDelete ? [[`${entity}.${field}`, onDelete] as const] : [];
        });
      }),
    );
  }

  async drift(view: SourceView): Promise<Drift> {
    return new Drift(this.tables(view).all, await this.readSchema());
  }

  /** What a frozen step does here, `current` being what the database holds. */
  plan(step: SetDiff, view: SourceView, current?: DatabaseSchema): Migration {
    return new Migration(step, this.tables(view), this.dialect, {
      current,
      tableName: this.tableName,
    });
  }

  /** Runs a step whole, or refuses it. */
  async apply(migration: Migration): Promise<string[]> {
    const statements = migration.statements();
    await this.run(statements);

    return statements;
  }

  /** How many rows hold something in a column. */
  async rowsHolding(table: string, column: string): Promise<number> {
    const { rows } = await this.db
      .selectFrom(table)
      .select(({ fn }) => fn.countAll().as('rows'))
      .where(column, 'is not', null)
      .executeTakeFirstOrThrow();

    return Number(rows);
  }

  private refuse(code: string, refusals: readonly Refusal[]): void {
    if (refusals.length > 0)
      throw new BootError(
        refusals.map(({ entity, field, reason }) => ({
          code,
          subject: `${entity}.${field}`,
          message: reason,
        })),
      );
  }

  private async run(statements: readonly string[]): Promise<void> {
    for (const statement of statements) await sql.raw(statement).execute(this.db);
  }

  /** How many rows are in the table of each column none of them can hold. */
  private async rowsWithout(
    missing: MissingSchema,
  ): Promise<Map<ReturnType<MissingSchema['unfillable']>[number], number>> {
    const counted = await Promise.all(
      missing.unfillable().map(async (one) => {
        const { rows } = await this.db
          .selectFrom(one.table.name)
          .select(({ fn }) => fn.countAll().as('rows'))
          .executeTakeFirstOrThrow();

        return [one, Number(rows)] as const;
      }),
    );

    return new Map(counted);
  }

  private untypedUuids(tables: Tables['all'], current: DatabaseSchema): string[] {
    return tables.flatMap((table) =>
      table.columns.flatMap((column) => {
        const currentType = current.column(table.name, column.name)?.type;
        if (
          currentType === undefined ||
          currentType === 'uuid' ||
          table.typeOf(column, this.dialect) !== 'uuid'
        )
          return [];

        return [
          `${table.name}.${column.name} — ${currentType}, where the entity stores a uuid: convert the column, ` +
            "or keep the ids it holds with primary({ generate: 'cuid2' })",
        ];
      }),
    );
  }
}
