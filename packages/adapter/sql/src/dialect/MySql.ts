import {
  MysqlAdapter,
  MysqlDialect,
  MysqlIntrospector,
  MysqlQueryCompiler,
  sql,
  type Expression,
  type Kysely,
} from 'kysely';
import { Server } from './Server.js';
import type { ColumnValues, ColumnDefinition } from './ColumnDefinition.js';

export class MySql extends Server {
  readonly name = 'mysql';

  readonly packages = ['mysql2'];

  readonly maxBindings = 60_000;

  override readonly returnsRows = false;

  override readonly upsert = 'on duplicate key';

  override readonly skipsExistingIndex = false;

  override readonly readsColumnReferences = false;

  protected readonly parts = {
    adapter: MysqlAdapter,
    compiler: MysqlQueryCompiler,
    introspector: MysqlIntrospector,
  };

  protected readonly uniqueViolation = /ER_DUP_ENTRY|Duplicate entry/i;

  protected readonly contention = /ER_LOCK_DEADLOCK|ER_LOCK_WAIT_TIMEOUT/;

  protected readonly referenceViolation = /foreign key constraint fails/i;

  protected readonly foreignKeys = sql<{ table: string; column: string; rule: string }>`
    select k.table_name as \`table\`, k.column_name as \`column\`, r.delete_rule as \`rule\`
    from information_schema.key_column_usage k join information_schema.referential_constraints r
    on r.constraint_schema = k.constraint_schema and r.constraint_name = k.constraint_name
    where k.table_schema = database() and k.referenced_table_name is not null`;

  protected readonly indexColumns = sql<{
    table: string;
    name: string;
    column: string | null;
    uniqueness: unknown;
  }>`
    select table_name as \`table\`, index_name as name, if(sub_part is null, column_name, null) as \`column\`, 1 - non_unique as uniqueness
    from information_schema.statistics where table_schema = database() order by table_name, index_name, seq_in_index`;

  override textLength(column: Expression<unknown>): Expression<number> {
    return sql<number>`char_length(${column})`;
  }

  override async longTextsOf(db: Kysely<any>): Promise<ReadonlySet<string>> {
    const { rows } = await sql<{ name: string }>`
      select concat(table_name, '.', column_name) as name from information_schema.columns where table_schema = database() and data_type like '%text'`.execute(
      db,
    );

    return new Set(rows.map((row) => row.name));
  }

  /** It takes the whole column again; what is not restated is lost. */
  override retypeColumn(table: string, column: ColumnDefinition, isKey = false): string {
    return this.compiler.schema
      .alterTable(table)
      .modifyColumn(column.name, sql.raw(this.columnType(column, isKey)), (builder) => {
        const withDefault =
          column.default === undefined
            ? builder
            : builder.defaultTo(this.defaultOf(column));

        return column.nullable ? withDefault : withDefault.notNull();
      })
      .compile().sql;
  }

  protected connect(url: string, [mysql]: any[]): MysqlDialect {
    return new MysqlDialect({ pool: mysql.createPool(url) });
  }

  /** A JSON column takes no literal, only an expression. */
  override defaultOf(column: ColumnDefinition): unknown {
    return column.type === 'object' || column.type === 'array'
      ? sql`(${sql.lit(column.default)})`
      : column.default;
  }

  protected typeFor(column: ColumnValues, isKey: boolean): string {
    switch (column.type) {
      case 'integer':
        return 'int';
      case 'number':
        return 'double';
      case 'boolean':
        return 'boolean';
      case 'object':
      case 'array':
        return 'json';
      default:
        return isKey ? `varchar(${this.keyLength(column)})` : 'text';
    }
  }
}
