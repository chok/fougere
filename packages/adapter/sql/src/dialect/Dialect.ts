import {
  DummyDriver,
  Kysely,
  sql,
  type DatabaseIntrospector,
  type DialectAdapter,
  type Expression,
  type QueryCompiler,
  type RawBuilder,
} from 'kysely';
import type { OnDelete } from '@fougere/schema';
import { Index } from './Index.js';
import type { DialectName } from './DialectName.js';
import type { ColumnValues, ColumnDefinition } from './ColumnDefinition.js';

/** What Kysely needs to write SQL for an engine, one of each by class. */
export interface KyselyParts {
  adapter: new () => DialectAdapter;
  compiler: new () => QueryCompiler;
  introspector: new (db: Kysely<any>) => DatabaseIntrospector;
}

/** What one engine does its own way; an engine states where it differs from the others. */
export abstract class Dialect {
  /** How long a text may be in a key, where an engine bounds it. */
  private static readonly KEY_LENGTH = 255;

  abstract readonly name: DialectName;

  /** The packages it opens with, which the app installs. */
  abstract readonly packages: readonly string[];

  /** How many values one statement may bind. */
  abstract readonly maxBindings: number;

  protected abstract readonly parts: KyselyParts;

  /** What it answers when a row already holds these values. */
  protected abstract readonly uniqueViolation: RegExp;

  /** What it answers when it gave a transaction up for another one. */
  protected abstract readonly contention: RegExp;

  /** What its message says of a foreign key that does not hold. */
  protected abstract readonly referenceViolation: RegExp;

  /** Reads its foreign keys, off what it says of itself. */
  protected abstract readonly foreignKeys: RawBuilder<{
    table: string;
    column: string;
    rule: string;
  }>;

  /** Reads its indexes, a row for each column of each one, in their order. */
  protected abstract readonly indexColumns: RawBuilder<{
    table: string;
    name: string;
    column: string | null;
    uniqueness: unknown;
  }>;

  /** Whether `INSERT … RETURNING` works; otherwise an insert is followed by a select. */
  readonly returnsRows: boolean = true;

  /** How it spells "write it, or replace what is there". */
  readonly upsert: 'on conflict' | 'on duplicate key' | undefined = 'on conflict';

  /** How a transaction holds a row: `for update` on the read, or `touch`, an update writing the key onto itself. */
  readonly rowLock: 'for update' | 'touch' = 'for update';

  /** How it reads a page: `limit … offset`, or `offset … fetch`, which needs an order. */
  readonly paging: 'limit' | 'fetch' = 'limit';

  readonly skipsExistingTable: boolean = true;

  /** Whether `CREATE INDEX IF NOT EXISTS` works. */
  readonly skipsExistingIndex: boolean = true;

  /** Whether it keeps a reference written beside its column; one that does not ignores it without a word. */
  readonly readsColumnReferences: boolean = true;

  /** Whether an empty table takes a required column; one that never does is made again instead. */
  readonly addsRequiredColumns: boolean = true;

  /** Whether a table may reference one that is created after it. */
  readonly referencesLaterTables: boolean = false;

  /** Whether it reads several rows to write from `values`, each cell cast to its column's type. */
  readonly updatesFromValues: boolean = false;

  private compilerInstance: Kysely<any> | undefined;

  /** The type a column takes from its shape. */
  protected abstract typeFor(column: ColumnValues, isKey: boolean): string;

  /** The type a column is emitted with: what the entity stated for this engine, else the shape's. */
  columnType(column: ColumnValues, isKey: boolean): string {
    return column.configuration?.columnType?.[this.name] ?? this.typeFor(column, isKey);
  }

  /** The length of a text in characters — what `maxLength` counts. */
  textLength(column: Expression<unknown>): Expression<number> {
    return sql<number>`length(${column})`;
  }

  /** Each column a foreign key is on now, `orders.customer_id`, and what it does of a deletion. */
  async foreignKeysOf(db: Kysely<any>): Promise<ReadonlyMap<string, OnDelete>> {
    const { rows } = await this.foreignKeys.execute(db);

    return new Map(
      rows.map(({ table, column, rule }) => [
        `${table}.${column}`,
        Dialect.onDeleteOf(rule),
      ]),
    );
  }

  isUniqueViolation(error: unknown): boolean {
    return this.uniqueViolation.test(Dialect.messageOf(error));
  }

  /** A key names no row, or a row still named was to go; an engine says which of the two in words of its own. */
  isReferenceViolation(error: unknown): boolean {
    return this.referenceViolation.test(Dialect.messageOf(error));
  }

  isContention(error: unknown): boolean {
    return this.contention.test(Dialect.messageOf(error));
  }

  /** A Kysely that writes this engine's SQL and is connected to nothing. */
  get compiler(): Kysely<any> {
    const {
      adapter: Adapter,
      compiler: Compiler,
      introspector: Introspector,
    } = this.parts;

    return (this.compilerInstance ??= new Kysely<any>({
      dialect: {
        createAdapter: () => new Adapter(),
        createDriver: () => new DummyDriver(),
        createIntrospector: (db) => new Introspector(db),
        createQueryCompiler: () => new Compiler(),
      },
    }));
  }

  /** Every index it holds now, whoever created it; one that reads part of the rows, or of a value, says nothing of the columns and is left out. */
  async indexesOf(db: Kysely<any>): Promise<Index[]> {
    const { rows } = await this.indexColumns.execute(db);
    const byName = Map.groupBy(rows, ({ table, name }) => `${table}.${name}`);

    return [...byName.values()].flatMap((parts) => {
      const columns = parts.flatMap(({ column }) => (column === null ? [] : [column]));

      return columns.length === parts.length
        ? [new Index(parts[0]!.table, columns, Number(parts[0]!.uniqueness) === 1)]
        : [];
    });
  }

  /** The texts too long to be in a key, `users.email`, on an engine that bounds one: they are made shorter before an index reads them. */
  async longTextsOf(_db: Kysely<any>): Promise<ReadonlySet<string>> {
    return new Set();
  }

  renameColumn(table: string, from: string, to: string): string {
    return this.compiler.schema.alterTable(table).renameColumn(from, to).compile().sql;
  }

  /** What a statement writes after `DEFAULT`. */
  defaultOf(column: ColumnDefinition): unknown {
    return column.default;
  }

  /** Gives a column its declared type, `undefined` where it already takes the wider values. */
  retypeColumn(
    table: string,
    column: ColumnDefinition,
    isKey = false,
  ): string | undefined {
    return this.compiler.schema
      .alterTable(table)
      .alterColumn(column.name, (altered) =>
        altered.setDataType(sql.raw(this.columnType(column, isKey))),
      )
      .compile().sql;
  }

  /** Why a column something else reads cannot be widened, `undefined` when it can. */
  widenRefusal(_isRead: boolean): string | undefined {
    return undefined;
  }

  protected keyLength(column: ColumnValues): number {
    const maxLength = column.bounds?.maxLength;

    return maxLength !== undefined && maxLength > 0 && maxLength <= Dialect.KEY_LENGTH
      ? maxLength
      : Dialect.KEY_LENGTH;
  }

  /** The messages and codes of an error and of what caused it, on one line. */
  /** `NO ACTION` refuses like `RESTRICT`, a moment later. */
  private static onDeleteOf(rule: string): OnDelete {
    const action = rule.toLowerCase().replace('_', ' ');

    return action === 'cascade' || action === 'set null' ? action : 'restrict';
  }

  private static messageOf(error: unknown): string {
    const { message, code, cause } = (error ?? {}) as {
      message?: unknown;
      code?: unknown;
      cause?: unknown;
    };
    const own = [message, code].filter((part) => typeof part === 'string').join(' ');

    return cause ? `${own} ${Dialect.messageOf(cause)}` : own;
  }
}
