/** Read across an app's sources — one SQL query over what can be attached. */
import { QueriedRows } from '@fougere/adapter-sql';
import type { Entity } from '@fougere/schema';
import { DuckDBInstance, type DuckDBConnection } from '@duckdb/node-api';
import { EntityTables, type ConnectOptions } from './EntityTables.js';

export type { ConnectOptions };
export type { SourceEntry } from './AttachedSource.js';

/** The app's sources, opened for one query to read several of them. */
export class Reads {
  private constructor(
    private readonly instance: DuckDBInstance,
    private readonly connection: DuckDBConnection,
    private readonly tables: EntityTables,
  ) {}

  static async open(options: ConnectOptions): Promise<Reads> {
    const tables = new EntityTables(options);
    const instance = await DuckDBInstance.create(':memory:');
    const reads = new Reads(instance, await instance.connect(), tables);
    try {
      for (const source of tables.sources)
        for (const statement of source.statements) await reads.connection.run(statement);
    } catch (failure) {
      await reads.close();
      throw failure;
    }

    return reads;
  }

  /** The attached sources, by name — what the scope actually opened. */
  get attached(): ReadonlyMap<string, string> {
    return new Map(this.tables.sources.map(({ name, target }) => [name, target]));
  }

  /** Name the shape the answer takes, then write the query. */
  read<E extends Entity>(
    shape: E,
  ): (sql: TemplateStringsArray, ...entities: unknown[]) => Promise<InstanceType<E>[]> {
    return async (parts, ...entities) => {
      const sql = parts
        .map(
          (part, at) =>
            part + (at < entities.length ? this.tables.tableOf(entities[at]) : ''),
        )
        .join('');
      const rows = (await this.connection.runAndReadAll(sql)).getRowObjects();

      return new QueriedRows(shape, sql).read(
        rows as Record<string, unknown>[],
      ) as InstanceType<E>[];
    };
  }

  async close(): Promise<void> {
    this.connection.closeSync();
    this.instance.closeSync();
  }
}

/** Open a read-only view of the app's sources. */
export function connectSources(options: ConnectOptions): Promise<Reads> {
  return Reads.open(options);
}
