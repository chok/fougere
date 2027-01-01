import { ConflictError, NotFoundError } from '@fougere/error';
import {
  type Fields,
  FieldSet,
  Generators,
  RowLifecycle,
  type SchemaView,
} from '@fougere/schema';
import type { Change } from './Change.js';
import type { ListOptions } from './ListOptions.js';
import { ListPage } from './ListPage.js';
import type { ListResult } from './ListResult.js';
import { RowCriteria } from './RowCriteria.js';
import { RowOrder } from './RowOrder.js';
import type { Storage } from './Storage.js';
import type { Store } from './Store.js';
import { Turns } from './Turns.js';
import { UniqueGroups } from './UniqueGroups.js';
import { UnnamedRowError } from './UnnamedRowError.js';
import type { Values } from './Values.js';

/** The storage of an entity over a store that only keeps rows by key: every gesture is derived from its five. */
export class StoreStorage implements Storage {
  /** The turn every write of an entity with a `unique` field takes, since only one at a time may look and then write. */
  private static readonly UNIQUE_TURN = '\u0000unique';

  private readonly fields: Fields;

  private readonly lifecycle: RowLifecycle;

  /** Absent when nothing names a row: each is then kept under a key of the store's own. */
  private readonly primary: string | undefined;

  private readonly unique: UniqueGroups;

  private readonly turns: Turns;

  private readonly order: RowOrder;

  constructor(
    private readonly entity: SchemaView,
    private readonly name: string,
    private readonly store: Store,
    private readonly shown: ReadonlySet<string> = new Set(
      Object.keys(entity.getFields()),
    ),
  ) {
    this.fields = entity.getFields();
    this.lifecycle = new RowLifecycle(this.fields);
    this.primary = new FieldSet(this.fields).primary;
    this.unique = new UniqueGroups(entity);
    this.turns = Turns.for(store);
    this.order = new RowOrder(this.primary ?? '');
  }

  client(): unknown {
    return this.store.client;
  }

  output(schema: SchemaView): Storage {
    return new StoreStorage(
      this.entity,
      this.name,
      this.store,
      new Set(Object.keys(schema.getFields())),
    );
  }

  async list(options: ListOptions = {}): Promise<ListResult<Values>> {
    const { where, orderBy, order, after, count } = options;
    if (after !== undefined) this.refuseUnnamed();
    const page = new ListPage(options, this.primary);
    const matching = where ? await this.matching(where) : await this.store.all();
    const sorted = orderBy ? this.order.byField(matching, orderBy, order) : matching;
    const ordered = page.isByKey() ? this.order.byKey(sorted) : sorted;
    const following = after === undefined ? ordered : this.order.after(ordered, after);
    const list = page.answer(following.slice(page.skippedRows), (row) => this.show(row));
    if (count) list.total = matching.length;

    return list;
  }

  async findById(id: string): Promise<Values | undefined> {
    this.refuseUnnamed();
    const row = await this.store.get(String(id));

    return row && this.show(row);
  }

  async findBy(criteria: Values): Promise<Values | undefined> {
    const [row] = await this.matching(criteria);

    return row && this.show(row);
  }

  async findAllBy(criteria: Values): Promise<Values[]> {
    return (await this.matching(criteria)).map((row) => this.show(row));
  }

  async findByKeys(ids: readonly string[]): Promise<Map<string, Values>> {
    this.refuseUnnamed();
    const found = new Map<string, Values>();
    for (const id of ids) {
      const row = await this.store.get(String(id));
      if (row) found.set(String(id), this.show(row));
    }

    return found;
  }

  async findAllByKeys(
    field: string,
    keys: readonly string[],
  ): Promise<Map<string, Values[]>> {
    if (keys.length === 0) return new Map();
    const keySet = new Set(keys.map(String));
    const rows = (await this.store.all()).filter((row) => keySet.has(String(row[field])));
    const byKey = Map.groupBy(rows, (row) => String(row[field]));

    return new Map(
      [...byKey].map(
        ([key, named]) => [key, named.map((row) => this.show(row))] as const,
      ),
    );
  }

  create(input: Partial<Values>): Promise<Values> {
    return this.keepingUnique(async () => {
      const row = await this.newRow(input);
      await this.refuseTaken(row);
      await this.keep(row);

      return this.show(row);
    });
  }

  createAll(inputs: readonly Partial<Values>[]): Promise<Values[]> {
    return this.keepingUnique(async () => {
      const rows = await Promise.all(inputs.map((input) => this.newRow(input)));
      this.refuseRepeated(rows);
      for (const [at, row] of rows.entries())
        await this.refuseTaken(row, rows.slice(0, at));
      for (const row of rows) await this.keep(row);

      return rows.map((row) => this.show(row));
    });
  }

  upsert(input: Partial<Values>): Promise<Values> {
    return this.put(input);
  }

  async upsertAll(inputs: readonly Partial<Values>[]): Promise<number> {
    for (const input of inputs) await this.put(input);

    return inputs.length;
  }

  async update(id: string, input: Partial<Values> | Change<Values>): Promise<Values> {
    this.refuseUnnamed();
    const key = String(id);

    return this.turns.take(key, async () => {
      const row = (await this.store.get(key)) ?? this.refuseMissing(id);
      const patch = typeof input === 'function' ? await input(this.show(row)) : input;

      return this.change(row, patch);
    });
  }

  async updateByKeys(
    ids: readonly string[],
    change: Change<Values>,
  ): Promise<Map<string, Values>> {
    this.refuseUnnamed();
    const keys = [...new Set(ids.map(String))].sort();

    return this.turns.takeAll(keys, async () => {
      const rows = await Promise.all(
        keys.map(async (key) => (await this.store.get(key)) ?? this.refuseMissing(key)),
      );
      const updated = new Map<string, Values>();
      for (const [at, row] of rows.entries())
        updated.set(keys[at]!, await this.change(row, await change(this.show(row))));

      return updated;
    });
  }

  async delete(id: string): Promise<boolean> {
    this.refuseUnnamed();

    return this.store.delete(String(id));
  }

  private async put(input: Partial<Values>): Promise<Values> {
    const primary = this.refuseUnnamed();

    return this.keepingUnique(async () => {
      const created = this.lifecycle.create(this.lifecycle.upsert(input));
      if (created[primary] === undefined)
        throw new Error(`${this.name}.upsert() needs a ${primary}.`);

      const known = await this.store.get(this.keyOf(created));
      const row = known ? { ...known, ...this.lifecycle.upsert(input, known) } : created;
      await this.refuseTaken(row, [], this.keyOf(created));
      await this.store.set(this.keyOf(created), row);

      return this.show(row);
    });
  }

  private change(row: Values, patch: Partial<Values>): Promise<Values> {
    const primary = this.refuseUnnamed();
    const changed = {
      ...row,
      ...this.lifecycle.update(patch, row),
      [primary]: row[primary],
    };

    return this.keepingUnique(async () => {
      await this.refuseTaken(changed);
      await this.keep(changed);

      return this.show(changed);
    });
  }

  private async newRow(input: Partial<Values>): Promise<Values> {
    const row = this.lifecycle.create(input);
    if (this.primary === undefined) return row;
    const id = row[this.primary];
    if (id === undefined)
      throw new Error(
        `${this.name}.create() needs a ${this.primary}: nothing generates it. Pass one.`,
      );
    if (await this.store.has(this.keyOf(row))) {
      this.refuseConflict(
        `${this.name}.create: '${this.primary}' ${JSON.stringify(id)} already exists.`,
      );
    }

    return row;
  }

  private keep(row: Values): Promise<void> {
    return this.store.set(this.keyOf(row), row);
  }

  private keyOf(row: Values): string {
    return this.primary === undefined
      ? Generators.resolve('uuidv7')()
      : String(row[this.primary]);
  }

  /** The field that names a row, or a refusal when none does. */
  private refuseUnnamed(): string {
    if (this.primary === undefined) throw new UnnamedRowError(this.name);

    return this.primary;
  }

  private show(row: Values): Values {
    return Object.fromEntries(
      Object.entries(row).filter(([field]) => this.shown.has(field)),
    );
  }

  private async matching(criteria: Values): Promise<Values[]> {
    const asked = new RowCriteria(this.fields, criteria);

    return (await this.store.all()).filter((row) => asked.matches(row));
  }

  private keepingUnique<R>(write: () => Promise<R>): Promise<R> {
    return this.unique.isEmpty()
      ? write()
      : this.turns.take(StoreStorage.UNIQUE_TURN, write);
  }

  /** Refuses a row whose `unique` fields another one holds — among those kept, and those written with it. */
  private async refuseTaken(
    row: Values,
    alsoWritten: readonly Values[] = [],
    key = this.keyOf(row),
  ): Promise<void> {
    if (this.unique.isEmpty()) return;

    const others = [
      ...(await this.store.all()).filter((other) => this.keyOf(other) !== key),
      ...alsoWritten,
    ];
    const shared = this.unique.sharedWith(others, row);
    if (shared)
      this.refuseConflict(
        `A row with these values already exists in ${this.name}: ${shared.join(', ')}.`,
      );
  }

  private refuseRepeated(rows: readonly Values[]): void {
    const keys = rows.map((row) => this.keyOf(row));
    const repeated = keys.find((key, at) => keys.indexOf(key) !== at);
    if (repeated !== undefined)
      this.refuseConflict(
        `${this.name}.createAll: '${this.primary}' ${JSON.stringify(repeated)} is given twice.`,
      );
  }

  private refuseConflict(message: string): never {
    throw new ConflictError(message);
  }

  private refuseMissing(id: string): never {
    throw new NotFoundError(`No row in ${this.name} for ${JSON.stringify(id)}.`);
  }
}
