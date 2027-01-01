import type { SourceView } from '@fougere/core';
import type { Database, DatabaseSchema, Migration, Table } from '@fougere/adapter-sql';
import type { SetDiff } from '@fougere/schema';

/** A column about to go, and how many rows hold something in it. */
export interface Loss {
  table: string;
  column: string;
  rows: number;
}

/** What a step does to one SQL source, read against the tables it holds. */
export class SourceMigration {
  private constructor(
    readonly source: string,
    private readonly database: Database,
    readonly plan: Migration,
    private readonly schema: DatabaseSchema,
    private readonly tables: readonly Table[],
    private readonly unfillable: Migration['refusals'],
  ) {}

  static async read(
    source: string,
    database: Database,
    step: SetDiff,
    view: SourceView,
  ): Promise<SourceMigration> {
    const schema = await database.readSchema();
    const tables = database.tables(view).all.filter((table) => schema.has(table.name));

    return new SourceMigration(
      source,
      database,
      database.plan(step, view, schema),
      schema,
      tables,
      await database.refusals(view),
    );
  }

  /** What the step may not decide, and the columns the rows already there cannot hold; one a rename brings is no addition. */
  refusals(): Migration['refusals'] {
    const renamed = new Set(
      this.plan.changes.flatMap((change) =>
        change.kind === 'renameColumn' ? [`${change.table}.${change.to}`] : [],
      ),
    );

    return [
      ...this.plan.refusals,
      ...this.unfillable.filter(
        ({ entity, field }) => !renamed.has(`${entity}.${field}`),
      ),
    ];
  }

  checked(): { source: string; tables: string[] } {
    return { source: this.source, tables: this.tables.map((table) => table.name) };
  }

  /** What the plan cannot decide and a reader should. */
  warnings(): string[] {
    return [
      ...this.plan.keptColumns.map(
        ({ table, column }) =>
          `${table}.${column} is kept — another frond still declares it`,
      ),
      ...this.tables.flatMap((table) => this.undeclaredRename(table)),
    ];
  }

  /** The columns that go, and how many rows hold something in each. */
  async losses(): Promise<Loss[]> {
    const dropped = this.plan.changes.filter((change) => change.kind === 'dropColumn');

    return Promise.all(
      dropped.map(async ({ table, column }) => ({
        table,
        column,
        rows: await this.database.rowsHolding(table, column),
      })),
    );
  }

  apply(): Promise<readonly string[]> {
    return this.database.apply(this.plan);
  }

  /** A column no field declares beside one being added is what a rename nobody declared looks like. */
  private undeclaredRename(table: Table): string[] {
    const { columns = [], added = [] } = this.schema.undeclaredColumns(table) ?? {};
    const planned = new Set(
      this.plan.changes
        .filter((change) => change.table === table.name)
        .map((change) => (change.kind === 'renameColumn' ? change.from : change.column)),
    );
    const left = columns.filter((column) => !planned.has(column));
    if (left.length === 0) return [];

    return [
      `${table.name} keeps ${left.join(', ')}, which no field declares, while ${added.join(', ')} is added — ` +
        `if one replaces the other, declare it on the entity: previous: { ${added[0]}: '${left[0]}' }`,
    ];
  }
}
