import type { ListOptions, ListResult, QueriedTable, SelectOption } from '@fougere/core';
import { ConflictError, isChange, NotFoundError, type Change } from '@fougere/core/contract';
import { applyCreate, applyUpdate, type SchemaView } from '@fougere/schema';
import type { Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import { NamedTables } from '../query/NamedTables.js';
import { Table } from '../table/Table.js';
import { Criteria } from './Criteria.js';
import { Page } from './Page.js';
import { PrimaryKey, type Id } from './PrimaryKey.js';
import { RowLocks } from './RowLocks.js';
import { RowMapping } from './RowMapping.js';
import { Slices } from './Slices.js';
import type { StorageHost } from './StorageHost.js';
import { UpdateFromValues } from './UpdateFromValues.js';
import { Upsert } from './Upsert.js';

type Values = Record<string, unknown>;

/** The rows of one entity in a SQL database. */
export class SqlStorage {
  private readonly table: Table;

  private readonly dialect: Dialect;

  private readonly rows: RowMapping;

  private readonly key: PrimaryKey;

  private readonly locks: RowLocks;

  private readonly upserts: Upsert;

  private readonly together: UpdateFromValues;

  /** The connection it runs on: the database's, or a transaction of it. */
  private db: Kysely<any>;

  /** The fields its answers hold, all of them when nothing narrows it. */
  private shown: SchemaView | undefined;

  constructor(private readonly host: StorageHost, entity: SchemaView, tableName: string) {
    const { db, dialect } = host;
    this.db = db;
    this.dialect = dialect;
    this.table = new Table(tableName, entity);
    this.rows = new RowMapping(this.table, entity, dialect);
    this.key = new PrimaryKey(this.rows);
    this.locks = new RowLocks(this.rows, this.key, dialect);
    this.upserts = new Upsert(this.rows, this.key, dialect);
    this.together = new UpdateFromValues(this.rows, this.key);
  }

  /** The same storage on another connection, a transaction most often. */
  within(db: Kysely<any>): SqlStorage {
    return Object.assign(Object.create(this) as SqlStorage, { db });
  }

  /** The same rows, answered through the fields of `schema` alone. */
  output(schema: SchemaView): SqlStorage {
    return Object.assign(Object.create(this) as SqlStorage, { shown: schema });
  }

  /** The Kysely instance this storage wraps — no validator sits behind it. */
  client(): Kysely<any> {
    return this.db;
  }

  /** A read-only Kysely over these tables, each under the name it was given. */
  query(tables: Record<string, QueriedTable>): Pick<Kysely<any>, 'selectFrom'> {
    const read = Object.entries(tables).map(([alias, { name, schema }]) => {
      const { name: table, columns } = new Table(this.host.tableName(name), schema);

      return [alias, this.db.selectFrom(table).select(columns.map((column) => column.name)).toOperationNode()] as const;
    });
    const db = this.db.withPlugin(NamedTables.plugin(new Map(read)));

    return { selectFrom: db.selectFrom.bind(db) as Kysely<any>['selectFrom'] };
  }

  async list(options: ListOptions & SelectOption = {}): Promise<ListResult<Values>> {
    const criteria = this.criteria(options.where);
    criteria.refuseOversized('list');
    const page = new Page(this.rows, this.key, this.dialect, options);
    const read = await page.apply(criteria.apply(this.selecting())).execute() as Values[];
    const list = page.of(read.map((row) => this.rows.fromRow(row)));
    if (options.count) list.total = await this.count(criteria);

    const { total, endCursor, hasMore } = list;

    return Object.assign(list.map(this.showing(options)), { total, endCursor, hasMore });
  }

  async findById(id: Id, options?: SelectOption): Promise<Values | undefined> {
    return this.answer(await this.key.where(this.selecting(), id).executeTakeFirst(), options);
  }

  async findBy(criteria: Values, options?: SelectOption): Promise<Values | undefined> {
    const matching = this.criteria(criteria).apply(this.selecting());

    return this.answer(await Page.cut(matching, this.dialect, 1).executeTakeFirst(), options);
  }

  async findAllBy(criteria: Values, options?: SelectOption): Promise<Values[]> {
    const read = await this.matching(criteria);
    const show = this.showing(options);

    return read.map((row) => show(this.rows.fromRow(row)));
  }

  /** Reads a set of rows by key, as few statements as they take. */
  async findByKeys(ids: readonly string[], options?: SelectOption): Promise<Map<string, Values>> {
    this.key.refuseComposite('findByKeys', 'read them one by one, or filter with `findAllBy`');
    if (ids.length === 0) return new Map();
    const show = this.showing(options);
    const [field] = this.key.fields;
    const read = await this.matching({ [field!]: [...ids] });

    return new Map(read.map((row) => this.rows.fromRow(row)).map((data) => [this.key.textIn(data), show(data)]));
  }

  /** The other direction of a relation, in one query — see the port's `findAllByKeys`. */
  async findAllByKeys(field: string, keys: readonly string[], options?: SelectOption): Promise<Map<string, Values[]>> {
    if (keys.length === 0) return new Map();

    return Map.groupBy(await this.findAllBy({ [field]: [...keys] }, options), (row) => String(row[field]));
  }

  async create(input: Values, options?: SelectOption): Promise<Values> {
    const [created] = await this.insert([applyCreate(this.rows.fields, input)]);

    return this.showing(options)(created!);
  }

  /** Every row or none, answered whole and in the order given: one INSERT, or several in a transaction. */
  async createAll(inputs: readonly Values[], options?: SelectOption): Promise<Values[]> {
    if (inputs.length === 0) return [];
    const slices = Slices.ofRows(inputs.map((input) => applyCreate(this.rows.fields, input)), this.table.columns.length, this.dialect.maxBindings);
    if (slices.length > 1 && !this.db.isTransaction) return this.inTransaction((bound) => bound.createAll(inputs, options));

    const created: Values[][] = [];
    for (const slice of slices) created.push(await this.insert(slice));

    return created.flat().map(this.showing(options));
  }

  /** Write the row, or make the existing one look like this — one statement. */
  async upsert(input: Values, options?: SelectOption): Promise<Values> {
    this.upserts.refuseUnsupported('upsert', 'Use findById, then create or update (the two steps are not atomic).');
    const data = applyCreate(this.rows.fields, applyUpdate(this.rows.fields, input));
    await this.upserts.one(this.db, data, input);

    return (await this.findById(this.key.idOf(data)!, options))!;
  }

  /** Upsert a whole page in one statement — what an import writes through. */
  async upsertAll(inputs: readonly Values[], _options?: SelectOption): Promise<number> {
    this.upserts.refuseUnsupported('upsertAll', 'Write the rows one by one with create or update (not atomic).');

    return this.upserts.all(this.db, inputs);
  }

  async update(id: Id, input: Values | Change<Values>, options?: SelectOption): Promise<Values> {
    if (isChange(input)) return [...(await this.changeHeld([id], input, options)).values()][0]!;

    const updated = await this.write(id, this.rows.toRow(applyUpdate(this.rows.fields, input)));
    if (!updated) this.refuseAbsent(id);

    return this.showing(options)(updated);
  }

  /** `update(id, change)` over a set: every row held by one statement, in key order, before any is written. */
  async updateByKeys(ids: readonly string[], change: Change<Values>, options?: SelectOption): Promise<Map<string, Values>> {
    this.key.refuseComposite('updateByKeys', 'update them one by one');

    return ids.length === 0 ? new Map() : this.changeHeld([...new Set(ids)].sort(), change, options);
  }

  async delete(id: Id): Promise<boolean> {
    if (!await this.findById(id)) return false;
    await this.key.where(this.db.deleteFrom(this.table.name) as any, id).execute();

    return true;
  }

  private selecting(): any {
    return this.db.selectFrom(this.table.name).selectAll();
  }

  private criteria(asked: Values = {}): Criteria {
    return new Criteria(this.rows, asked, this.dialect.maxBindings);
  }

  /** The rows as the engine answers them, in as many statements as their criteria take. */
  private async matching(asked: Values): Promise<Values[]> {
    const parts: Values[][] = [];
    for (const part of this.criteria(asked).parts()) parts.push(await part.apply(this.selecting()).execute());

    return parts.flat();
  }

  private async count(criteria: Criteria): Promise<number> {
    const counting = this.db.selectFrom(this.table.name).select((is: any) => is.fn.countAll().as('count'));
    const row = await criteria.apply(counting as any).executeTakeFirst() as { count?: unknown } | undefined;

    return Number(row?.count ?? 0);
  }

  /** What an answer keeps of a row: the fields asked for, or those of this view of it. */
  private showing({ select = this.shown }: SelectOption = {}): (data: Values) => Values {
    if (!select) return (data) => data;
    const fields = Object.keys(select.getFields());

    return (data) => Object.fromEntries(fields.filter((field) => field in data).map((field) => [field, data[field]]));
  }

  private answer(row: Values | undefined, options?: SelectOption): Values | undefined {
    return row && this.showing(options)(this.rows.fromRow(row));
  }

  private inTransaction<Result>(work: (bound: SqlStorage) => Promise<Result>): Promise<Result> {
    return this.db.transaction().execute((transaction) => work(this.within(transaction)));
  }

  /** One INSERT, each row answered as the engine keeps it. */
  private async insert(rows: Values[]): Promise<Values[]> {
    const insert = this.db.insertInto(this.table.name).values(rows.map((data) => this.rows.toRow(data)));
    if (!this.dialect.returnsRows) {
      await this.refusing(() => insert.execute());
      const read: Values[] = [];
      for (const data of rows) read.push(await this.reread(data) ?? data);

      return read;
    }

    const written = (await this.refusing(() => insert.returningAll().execute())).map((row) => this.rows.fromRow(row));
    const byKey = new Map(written.map((data) => [this.key.textIn(data), data]));

    return rows.map((data) => byKey.get(this.key.textIn(data)) ?? data);
  }

  private async reread(data: Values): Promise<Values | undefined> {
    const id = this.key.idOf(data);
    const row = id !== undefined && await this.key.where(this.selecting(), id).executeTakeFirst();

    return row ? this.rows.fromRow(row) : undefined;
  }

  /** Each row held, then written with what `change` computes from it. */
  private async changeHeld(ids: readonly Id[], change: Change<Values>, options?: SelectOption): Promise<Map<string, Values>> {
    if (!this.db.isTransaction) return this.inTransaction((bound) => bound.changeHeld(ids, change, options));

    const held = await this.refusing(() => this.locks.take(this.db, ids));
    const absent = ids.find((id) => !held.has(this.key.textOf(id)));
    if (absent !== undefined) this.refuseAbsent(absent);

    const patches = new Map<string, Values>();
    const show = this.showing();
    for (const id of ids) {
      const key = this.key.textOf(id);
      patches.set(key, this.rows.toRow(applyUpdate(this.rows.fields, await change(show(held.get(key)!)))));
    }
    const written = await this.writeAll(ids, patches);
    const answer = this.showing(options);

    return new Map([...written].map(([key, data]) => [key, answer(data)]));
  }

  private async writeAll(ids: readonly Id[], patches: ReadonlyMap<string, Values>): Promise<Map<string, Values>> {
    if (this.dialect.updatesFromValues && this.together.takes(patches)) {
      const rows = await this.refusing(() => this.together.run(this.db, patches));

      return new Map(rows.map((row) => this.rows.fromRow(row)).map((data) => [this.key.textIn(data), data]));
    }

    const written = new Map<string, Values>();
    for (const id of ids) {
      const key = this.key.textOf(id);
      written.set(key, (await this.write(id, patches.get(key)!))!);
    }

    return written;
  }

  /** One row changed and read back; a change of nothing only reads it. */
  private async write(id: Id, row: Values): Promise<Values | undefined> {
    const reading = async (): Promise<Values | undefined> => this.key.where(this.selecting(), id).executeTakeFirst();
    if (Object.keys(row).length === 0) return this.whole(await reading());

    const update = this.key.where(this.db.updateTable(this.table.name).set(row) as any, id);
    if (this.dialect.returnsRows) return this.whole(await this.refusing(() => update.returningAll().executeTakeFirst()));
    await this.refusing(() => update.execute());

    return this.whole(await reading());
  }

  private whole(row: Values | undefined): Values | undefined {
    return row && this.rows.fromRow(row);
  }

  private refuseAbsent(id: Id): never {
    throw new NotFoundError(`No row in ${this.table.name} for ${JSON.stringify(id)}.`);
  }

  /** Says what the engine refused of a write as a conflict its caller can act on. */
  private async refusing<Result>(write: () => Promise<Result>): Promise<Result> {
    try {
      return await write();
    } catch (cause) {
      if (this.dialect.isContention(cause)) {
        throw new ConflictError(`Another write held these rows of ${this.table.name}; try again.`, { cause });
      }
      if (!this.dialect.isUniqueViolation(cause)) throw cause;
      throw new ConflictError(`A row with these values already exists in ${this.table.name}.`, { cause });
    }
  }
}
