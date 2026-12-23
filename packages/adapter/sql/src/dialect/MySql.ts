import { MysqlAdapter, MysqlDialect, MysqlIntrospector, MysqlQueryCompiler, sql, type Expression, type Kysely } from 'kysely';
import type { Column } from '../table/Column.js';
import type { ColumnValues } from './Dialect.js';
import { Server } from './Server.js';

export class MySql extends Server {
  readonly name = 'mysql';

  readonly packages = ['mysql2'];

  readonly maxBindings = 60_000;

  override readonly returnsRows = false;

  override readonly upsert = 'on duplicate key';

  override readonly skipsExistingIndex = false;

  protected readonly parts = { adapter: MysqlAdapter, compiler: MysqlQueryCompiler, introspector: MysqlIntrospector };

  protected readonly uniqueViolation = /ER_DUP_ENTRY|Duplicate entry/i;

  protected readonly contention = /ER_LOCK_DEADLOCK|ER_LOCK_WAIT_TIMEOUT/;

  override textLength(column: Expression<unknown>): Expression<number> {
    return sql<number>`char_length(${column})`;
  }

  override async indexesOf(db: Kysely<any>): Promise<ReadonlySet<string>> {
    const { rows } = await sql<{ name: string }>`
      select distinct index_name as name from information_schema.statistics where table_schema = database()`.execute(db);

    return new Set(rows.map((row) => row.name));
  }

  /** It takes the whole column again; what is not restated is lost. */
  override widenColumn(table: string, column: Column): string {
    return this.compiler.schema.alterTable(table)
      .modifyColumn(column.name, sql.raw(this.columnType(column, false)), (built) => {
        const filled = column.default === undefined ? built : built.defaultTo(column.default);

        return column.nullable ? filled : filled.notNull();
      })
      .compile().sql;
  }

  protected connect(url: string, [mysql]: any[]): MysqlDialect {
    return new MysqlDialect({ pool: mysql.createPool(url) });
  }

  protected typeFor(column: ColumnValues, keyed: boolean): string {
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
        return keyed ? `varchar(${this.keyLength(column)})` : 'text';
    }
  }
}
