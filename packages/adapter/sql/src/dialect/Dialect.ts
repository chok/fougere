import { DummyDriver, Kysely, sql, type DatabaseIntrospector, type DialectAdapter, type Expression, type QueryCompiler } from 'kysely';
import type { ColumnDef } from '../table/ColumnDef.js';
import type { DialectName } from './DialectName.js';

/** What Kysely needs to write SQL for an engine, one of each by class. */
export interface KyselyParts {
  adapter: new () => DialectAdapter;
  compiler: new () => QueryCompiler;
  introspector: new (db: Kysely<any>) => DatabaseIntrospector;
}

/** A column that takes the values of a wider type, `before` being its name until this step renames it. */
export interface WidenedColumn {
  table: string;
  column: string;
  before: string;
  definition: ColumnDef;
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

  /** Whether `INSERT … RETURNING` works; otherwise an insert is followed by a select. */
  readonly returnsRows: boolean = true;

  /** How it spells "write it, or replace what is there". */
  readonly upsert: 'on conflict' | 'on duplicate key' | undefined = 'on conflict';

  /** How a transaction holds a row: `for update` on the read, or `touch`, an update writing the key onto itself. */
  readonly rowLock: 'for update' | 'touch' = 'for update';

  /** How it reads a page: `limit … offset`, or `offset … fetch`, which needs an order. */
  readonly paging: 'limit' | 'fetch' = 'limit';

  readonly skipsExistingTable: boolean = true;

  /** Whether `CREATE INDEX IF NOT EXISTS` works; otherwise the live indexes are read first. */
  readonly skipsExistingIndex: boolean = true;

  /** Whether a table may reference one that is created after it. */
  readonly referencesLaterTables: boolean = false;

  /** Whether it reads several rows to write from `values`, each cell cast to its column's type. */
  readonly updatesFromValues: boolean = false;

  private writer: Kysely<any> | undefined;

  /** The type a column takes from its shape. */
  protected abstract typeFor(column: ColumnDef, keyed: boolean): string;

  /** The type a column is emitted with: what the entity stated for this engine, else the shape's. */
  columnType(column: ColumnDef, keyed: boolean): string {
    return column.stated?.columnType?.[this.name] ?? this.typeFor(column, keyed);
  }

  /** The length of a text in characters — what `maxLength` counts. */
  textLength(column: Expression<unknown>): Expression<number> {
    return sql<number>`length(${column})`;
  }

  isUniqueViolation(error: unknown): boolean {
    return this.uniqueViolation.test(Dialect.messageOf(error));
  }

  isContention(error: unknown): boolean {
    return this.contention.test(Dialect.messageOf(error));
  }

  /** A Kysely that writes this engine's SQL and is connected to nothing. */
  get compiler(): Kysely<any> {
    const { adapter: Adapter, compiler: Compiler, introspector: Introspector } = this.parts;

    return this.writer ??= new Kysely<any>({
      dialect: {
        createAdapter: () => new Adapter(),
        createDriver: () => new DummyDriver(),
        createIntrospector: (db) => new Introspector(db),
        createQueryCompiler: () => new Compiler(),
      },
    });
  }

  /** The indexes already there, read where `CREATE INDEX` cannot skip one. */
  async indexesOf(_db: Kysely<any>): Promise<ReadonlySet<string>> {
    return new Set();
  }

  renameColumn(table: string, from: string, to: string): string {
    return this.compiler.schema.alterTable(table).renameColumn(from, to).compile().sql;
  }

  /** `undefined` where a column already takes the wider values. */
  widenColumn({ table, column, definition }: WidenedColumn): string | undefined {
    return this.compiler.schema.alterTable(table)
      .alterColumn(column, (altered) => altered.setDataType(sql.raw(this.columnType(definition, false))))
      .compile().sql;
  }

  /** Why a column something else reads cannot be widened, `undefined` when it can. */
  whyNotWidened(_isRead: boolean): string | undefined {
    return undefined;
  }

  protected keyLength(column: ColumnDef): number {
    const declared = column.bounds?.maxLength;

    return declared !== undefined && declared > 0 && declared <= Dialect.KEY_LENGTH ? declared : Dialect.KEY_LENGTH;
  }

  /** The messages and codes of an error and of what caused it, on one line. */
  private static messageOf(error: unknown): string {
    const { message, code, cause } = (error ?? {}) as { message?: unknown; code?: unknown; cause?: unknown };
    const own = [message, code].filter((part) => typeof part === 'string').join(' ');

    return cause ? `${own} ${Dialect.messageOf(cause)}` : own;
  }
}
