import { Turns } from '@fougere/core/contract';
import { sql, type Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { PrimaryKey } from './PrimaryKey.js';
import type { RowMapping } from './RowMapping.js';

/** Rows held by a transaction until it ends, so nothing writes them between a read and a write. */
export class RowLocks {
  /** The keys each transaction holds already, which it does not wait for again. */
  private static readonly lockedKeys = new WeakMap<object, Set<string>>();

  private readonly turns = new Turns();

  constructor(
    private readonly rows: RowMapping,
    private readonly key: PrimaryKey,
    private readonly dialect: Dialect,
  ) {}

  /** Holds these rows and reads them, by the text of their key. */
  acquire(
    transaction: Kysely<any>,
    ids: readonly string[],
  ): Promise<Map<string, Record<string, unknown>>> {
    return this.inTurn(
      transaction,
      ids.map((id) => String(id)),
      async () => {
        const read = await this.lock(transaction, ids);

        return new Map(
          read
            .map((row) => this.rows.fromRow(row))
            .map((data) => [this.key.textOfRow(data), data]),
        );
      },
    );
  }

  private async lock(
    transaction: Kysely<any>,
    ids: readonly string[],
  ): Promise<Record<string, unknown>[]> {
    const { name } = this.rows.table;
    const { column } = this.key;
    const read = this.key
      .whereAny(transaction.selectFrom(name).selectAll() as any, ids)
      .orderBy(column);
    if (this.dialect.rowLock === 'for update') return read.forUpdate().execute();

    await this.key
      .whereAny(
        transaction.updateTable(name).set({ [column!]: sql.ref(column!) }) as any,
        ids,
      )
      .execute();

    return read.execute();
  }

  /** One caller of this process at a time on a key, since a connection may be shared where the engine would queue them. */
  private inTurn<Result>(
    transaction: Kysely<any>,
    keys: readonly string[],
    lock: () => Promise<Result>,
  ): Promise<Result> {
    const ownKeys = RowLocks.lockedKeys.get(transaction) ?? new Set<string>();
    RowLocks.lockedKeys.set(transaction, ownKeys);
    const keysToLock = keys
      .map((key) => `${this.rows.table.name} ${key}`)
      .filter((key) => !ownKeys.has(key));

    return this.turns.takeAll(keysToLock, () =>
      lock().finally(() => {
        for (const key of keysToLock) ownKeys.add(key);
      }),
    );
  }
}
