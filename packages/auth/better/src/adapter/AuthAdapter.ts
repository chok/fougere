import { createAdapterFactory } from 'better-auth/adapters';
import type { CleanedWhere, CustomAdapter } from 'better-auth/adapters';
import type { BetterAuthOptions } from 'better-auth';
import { FougereError, type Storage } from '@fougere/core';
import { Criteria } from './Criteria.js';

/** The storage of each better-auth model, by its name. */
export type Storages = ReadonlyMap<string, Storage>;

type Row = Record<string, unknown>;
type Asked = { model: string; where: CleanedWhere[] };
type Listed = {
  model: string;
  where?: CleanedWhere[];
  limit?: number;
  offset?: number;
  sortBy?: { field: string; direction: 'asc' | 'desc' };
};

/** Runs `work` with storages whose writes stand or fall together. */
export type Together = <Answered>(
  work: (storages: Storages) => Promise<Answered>,
) => Promise<Answered>;

type Database = ReturnType<ReturnType<typeof createAdapterFactory>>;

/** What better-auth reads and writes, through the storages of the app. */
export class AuthAdapter {
  private static readonly CONFIG = {
    adapterId: 'fougere',
    adapterName: 'Fougere Adapter',
    usePlural: false,
    supportsArrays: false,
    supportsJSON: false,
    supportsDates: true,
    supportsBooleans: true,
  };

  private constructor(private readonly storages: Storages) {}

  /** The `database` of better-auth; without `together`, the writes of a sign-up land one by one. */
  static database(
    storages: Storages,
    together?: Together,
  ): (options: BetterAuthOptions) => Database {
    const on = (
      rows: Storages,
      options: BetterAuthOptions,
      transaction?: Together,
    ): Database =>
      createAdapterFactory({
        config: {
          ...AuthAdapter.CONFIG,
          ...(transaction && {
            transaction: (work) => transaction((held) => work(on(held, options))),
          }),
        },
        adapter: () => new AuthAdapter(rows).gestures as CustomAdapter,
      })(options);

    return (options) => on(storages, options, together);
  }

  private get gestures() {
    return {
      create: ({ model, data }: { model: string; data: Row }) =>
        this.storageOf(model).create(data),
      findOne: async ({ model, where }: Asked) =>
        (await this.rowOf(model, where)) ?? null,
      findMany: (asked: Listed) => this.list(asked),
      count: async ({ model, where }: Listed) =>
        (
          await this.storageOf(model).list({
            where: new Criteria(where).fields,
            limit: 1,
            count: true,
          })
        ).total ?? 0,
      update: ({ model, where, update }: Asked & { update: Row }) =>
        this.updateOne(model, where, update),
      updateMany: (asked: Asked & { update: Row }) => this.updateAll(asked),
      delete: async ({ model, where }: Asked) => {
        const row = await this.rowOf(model, where);
        if (row) await this.storageOf(model).delete(row.id as string);
      },
      deleteMany: (asked: Asked) => this.deleteAll(asked),
    };
  }

  private async list({ model, where, limit, offset, sortBy }: Listed): Promise<Row[]> {
    return this.storageOf(model).list({
      where: new Criteria(where).fields,
      limit,
      offset,
      ...(sortBy && { orderBy: sortBy.field, order: sortBy.direction }),
    });
  }

  private async updateOne(
    model: string,
    where: CleanedWhere[],
    update: Row,
  ): Promise<Row | null> {
    const row = await this.rowOf(model, where);

    return row ? this.storageOf(model).update(row.id as string, update) : null;
  }

  private async updateAll({
    model,
    where,
    update,
  }: Asked & { update: Row }): Promise<number> {
    const rows = await this.rowsOf(model, where);
    for (const { id } of rows) await this.storageOf(model).update(id as string, update);

    return rows.length;
  }

  /** How many this call took out: of two asking for the same row, one only is told it had it. */
  private async deleteAll({ model, where }: Asked): Promise<number> {
    let deleted = 0;
    for (const { id } of await this.rowsOf(model, where))
      if (await this.storageOf(model).delete(id as string)) deleted++;

    return deleted;
  }

  private rowOf(model: string, where: CleanedWhere[]): Promise<Row | undefined> {
    return this.storageOf(model).findBy(new Criteria(where).fields);
  }

  private rowsOf(model: string, where: CleanedWhere[]): Promise<Row[]> {
    return this.storageOf(model).findAllBy(new Criteria(where).fields);
  }

  private storageOf(model: string): Storage {
    const storage = this.storages.get(model);
    if (storage) return storage;

    throw new FougereError(
      `better-auth asks for the rows of '${model}', and no entity holds them. It has ${[...this.storages.keys()].join(', ')}.`,
    );
  }
}
