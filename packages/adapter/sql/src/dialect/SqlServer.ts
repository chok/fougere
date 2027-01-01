import {
  MssqlAdapter,
  MssqlIntrospector,
  MssqlQueryCompiler,
  sql,
  type Expression,
  type Kysely,
} from 'kysely';
import { Server } from './Server.js';
import { SqlServerDriver } from './SqlServerDriver.js';
import type { ColumnValues, ColumnDefinition } from './ColumnDefinition.js';

export class SqlServer extends Server {
  readonly name = 'mssql';

  readonly packages = ['tedious', 'tarn'];

  readonly maxBindings = 2_000;

  override readonly returnsRows = false;

  override readonly upsert = undefined;

  override readonly rowLock = 'touch';

  override readonly paging = 'fetch';

  override readonly skipsExistingTable = false;

  override readonly skipsExistingIndex = false;

  protected readonly parts = {
    adapter: MssqlAdapter,
    compiler: MssqlQueryCompiler,
    introspector: MssqlIntrospector,
  };

  protected readonly uniqueViolation =
    /\b(2627|2601)\b|Violation of UNIQUE KEY|Cannot insert duplicate key/i;

  protected readonly contention = /\b1205\b|deadlocked/i;

  protected readonly referenceViolation =
    /\b(FOREIGN KEY|REFERENCE|SAME TABLE REFERENCE) constraint/i;

  protected readonly foreignKeys = sql<{ table: string; column: string; rule: string }>`
    select object_name(c.parent_object_id) as [table], col_name(c.parent_object_id, c.parent_column_id) as [column], k.delete_referential_action_desc as [rule]
    from sys.foreign_key_columns c join sys.foreign_keys k on k.object_id = c.constraint_object_id where k.is_disabled = 0`;

  protected readonly indexColumns = sql<{
    table: string;
    name: string;
    column: string | null;
    uniqueness: unknown;
  }>`
    select object_name(i.object_id) as [table], i.name as name, col_name(c.object_id, c.column_id) as [column], cast(i.is_unique as int) as uniqueness
    from sys.indexes i join sys.index_columns c on c.object_id = i.object_id and c.index_id = i.index_id
    where objectproperty(i.object_id, 'IsUserTable') = 1 and i.has_filter = 0 and c.is_included_column = 0 order by i.object_id, i.index_id, c.key_ordinal`;

  override textLength(column: Expression<unknown>): Expression<number> {
    return sql<number>`datalength(${column}) / 2`;
  }

  override async longTextsOf(db: Kysely<any>): Promise<ReadonlySet<string>> {
    const { rows } = await sql<{ name: string }>`
      select object_name(object_id) + '.' + name as name from sys.columns where max_length = -1 and objectproperty(object_id, 'IsUserTable') = 1`.execute(
      db,
    );

    return new Set(rows.map((row) => row.name));
  }

  override renameColumn(table: string, from: string, to: string): string {
    return `exec sp_rename '${table}.${from}', '${to}', 'COLUMN'`;
  }

  override retypeColumn(table: string, column: ColumnDefinition, isKey = false): string {
    return `alter table "${table}" alter column "${column.name}" ${this.columnType(column, isKey)}${column.nullable ? '' : ' not null'}`;
  }

  override widenRefusal(isRead: boolean): string | undefined {
    return isRead
      ? 'SQL Server alters no column a default, a CHECK or an index reads — drop it, change the column, put it back'
      : undefined;
  }

  /** `mssql://user:password@host:1433/database` — tedious takes an object and reads no url. */
  static connectionOf(url: string) {
    const { hostname: server, port, pathname, username, password } = new URL(url);
    const authentication = {
      type: 'default',
      options: {
        userName: decodeURIComponent(username),
        password: decodeURIComponent(password),
      },
    };

    return {
      server,
      authentication,
      options: {
        port: port ? Number(port) : 1433,
        database: decodeURIComponent(pathname.slice(1)) || undefined,
        trustServerCertificate: true,
      },
    };
  }

  protected connect(url: string, [tedious, tarn]: any[]): SqlServerDriver {
    return new SqlServerDriver({
      tarn: { ...tarn, options: { min: 0, max: 10 } },
      tedious: {
        ...tedious,
        connectionFactory: () => new tedious.Connection(SqlServer.connectionOf(url)),
      },
    });
  }

  protected typeFor(column: ColumnValues, isKey: boolean): string {
    switch (column.type) {
      case 'integer':
        return 'int';
      case 'number':
        return 'float';
      case 'boolean':
        return 'bit';
      case 'object':
      case 'array':
        return 'nvarchar(max)';
      default:
        return isKey ? `nvarchar(${this.keyLength(column)})` : 'nvarchar(max)';
    }
  }
}
