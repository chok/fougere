import type { ListOptions, ListResult, QueriedTable, SelectOption } from '@fougere/core';
import { BrokenReferenceError, ConflictError, isChange, NotFoundError, type Change } from '@fougere/core/contract';
import type { SchemaView } from '@fougere/schema';
import type { Kysely } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import { NamedTables } from '../query/NamedTables.js';
import { Table } from '../table/Table.js';
import { Criteria } from './Criteria.js';
import { Page } from './Page.js';
import { PrimaryKey } from './PrimaryKey.js';
import { RowLocks } from './RowLocks.js';
import { RowSwap } from './RowSwap.js';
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

  private readonly upsertStatement: Upsert;

  private readonly batchUpdate: UpdateFromValues;

  private readonly swap: RowSwap;

  /** The connection it runs on: the database's, or a transaction of it. */
  private db: Kysely<any>;

  /** The fields its answers hold, all of them when nothing narrows it. */
  private view: SchemaView | undefined;

  constructor(private readonly host: StorageHost, entity: SchemaView, tableName: string) {
    const { db, dialect } = host;
    this.db = db;
    this.dialect = dialect;
    this.table = new Table(tableName, entity);
    this.rows = new RowMapping(this.table, entity, dialect);
    this.key = new PrimaryKey(this.rows);
    this.locks = new RowLocks(this.rows, this.key, dialect);
    this.upsertStatement = new Upsert(this.rows, this.key, dialect);
    this.batchUpdate = new UpdateFromValues(this.rows, this.key);
    this.swap = new RowSwap(this.rows, this.key);
  }

  /** The same storage on another connection, a transaction most often. */
  within(db: Kysely<any>): SqlStorage {
    return Object.assign(Object.create(this) as SqlStorage, { db });
  }

  /** The same rows, answered through the fields of `schema` alone. */
  output(schema: SchemaView): SqlStorage {
    return Object.assign(Object.create(this) as SqlStorage, { view: schema });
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
    const read = await page.apply(criteria.apply(this.selectAll())).execute() as Values[];
    const list = page.toList(read.map((row) => this.rows.fromRow(row)));
    if (options.count) list.total = await this.count(criteria);

    const { total, endCursor, hasMore } = list;

    return Object.assign(list.map(this.fieldSelector(options)), { total, endCursor, hasMore });
  }

  async findById(id: string, options?: SelectOption): Promise<Values | undefined> {
    return this.toAnswer(await this.key.where(this.selectAll(), id).executeTakeFirst(), options);
  }

  async findBy(criteria: Values, options?: SelectOption): Promise<Values | undefined> {
    const query = this.criteria(criteria).apply(this.selectAll());

    return this.toAnswer(await Page.limit(query, this.dialect, 1).executeTakeFirst(), options);
  }

  async findAllBy(criteria: Values, options?: SelectOption): Promise<Values[]> {
    const read = await this.findRows(criteria);
    const selectFields = this.fieldSelector(options);

    return read.map((row) => selectFields(this.rows.fromRow(row)));
  }

  /** Reads a set of rows by key, as few statements as they take. */
  async findByKeys(ids: readonly string[], options?: SelectOption): Promise<Map<string, Values>> {
    const field = this.key.refuseUnnamed();
    if (ids.length === 0) return new Map();
    const selectFields = this.fieldSelector(options);
    const read = await this.findRows({ [field]: [...ids] });

    return new Map(read.map((row) => this.rows.fromRow(row)).map((data) => [this.key.textOfRow(data), selectFields(data)]));
  }

  /** The other direction of a relation, in one query — see the port's `findAllByKeys`. */
  async findAllByKeys(field: string, keys: readonly string[], options?: SelectOption): Promise<Map<string, Values[]>> {
    if (keys.length === 0) return new Map();

    return Map.groupBy(await this.findAllBy({ [field]: [...keys] }, options), (row) => String(row[field]));
  }

  async create(input: Values, options?: SelectOption): Promise<Values> {
    const [created] = await this.insert([this.rows.lifecycle.create(input)]);

    return this.fieldSelector(options)(created!);
  }

  /** Every row or none, answered whole and in the order given: one INSERT, or several in a transaction. */
  async createAll(inputs: readonly Values[], options?: SelectOption): Promise<Values[]> {
    if (inputs.length === 0) return [];
    const slices = Slices.ofRows(inputs.map((input) => this.rows.lifecycle.create(input)), this.table.columns.length, this.dialect.maxBindings);
    if (slices.length > 1 && !this.db.isTransaction) return this.inTransaction((storage) => storage.createAll(inputs, options));

    const created: Values[][] = [];
    for (const slice of slices) created.push(await this.insert(slice));

    return created.flat().map(this.fieldSelector(options));
  }

  /** Write the row, or make the existing one look like this — one statement. */
  async upsert(input: Values, options?: SelectOption): Promise<Values> {
    this.key.refuseUnnamed();
    this.upsertStatement.refuseUnsupported('upsert', 'Use findById, then create or update (the two steps are not atomic).');

    return this.changingInside([input], async (storage, [changed]) => {
      const data = this.rows.lifecycle.create(this.rows.lifecycle.upsert(changed!));
      await this.upsertStatement.one(storage.db, data, changed!);

      return (await storage.findById(this.key.idOf(data)!, options))!;
    });
  }

  /** Upsert a whole page in one statement — what an import writes through. */
  async upsertAll(inputs: readonly Values[], _options?: SelectOption): Promise<number> {
    this.key.refuseUnnamed();
    this.upsertStatement.refuseUnsupported('upsertAll', 'Write the rows one by one with create or update (not atomic).');

    return this.changingInside(inputs, (storage, changed) => this.upsertStatement.all(storage.db, changed));
  }

  async update(id: string, input: Values | Change<Values>, options?: SelectOption): Promise<Values> {
    if (isChange(input) || this.rows.lifecycle.needsStored(input)) {
      return [...(await this.updateLocked([id], isChange(input) ? input : () => input, options)).values()][0]!;
    }

    const updated = await this.write(id, this.rows.toRow(this.rows.lifecycle.update(input)));
    if (!updated) this.refuseMissing(id);

    return this.fieldSelector(options)(updated);
  }

  /** `update(id, change)` over a set: every row held by one statement, in key order, before any is written. */
  async updateByKeys(ids: readonly string[], change: Change<Values>, options?: SelectOption): Promise<Map<string, Values>> {
    this.key.refuseUnnamed();

    return ids.length === 0 ? new Map() : this.updateLocked([...new Set(ids)].sort(), change, options);
  }

  async delete(id: string): Promise<boolean> {
    if (!await this.findById(id)) return false;
    await this.translateErrors(() => this.key.where(this.db.deleteFrom(this.table.name) as any, id).execute());

    return true;
  }

  private selectAll(): any {
    return this.db.selectFrom(this.table.name).selectAll();
  }

  private criteria(criteria: Values = {}): Criteria {
    return new Criteria(this.rows, criteria, this.dialect.maxBindings);
  }

  /** The rows as the engine answers them, in as many statements as their criteria take. */
  private async findRows(criteria: Values): Promise<Values[]> {
    const parts: Values[][] = [];
    for (const part of this.criteria(criteria).split()) parts.push(await part.apply(this.selectAll()).execute());

    return parts.flat();
  }

  private async count(criteria: Criteria): Promise<number> {
    const query = this.db.selectFrom(this.table.name).select((is: any) => is.fn.countAll().as('count'));
    const row = await criteria.apply(query as any).executeTakeFirst() as { count?: unknown } | undefined;

    return Number(row?.count ?? 0);
  }

  /** What an answer keeps of a row: the fields asked for, or those of this view of it. */
  private fieldSelector({ select = this.view }: SelectOption = {}): (data: Values) => Values {
    if (!select) return (data) => data;
    const fields = Object.keys(select.getFields());

    return (data) => Object.fromEntries(fields.filter((field) => field in data).map((field) => [field, data[field]]));
  }

  private toAnswer(row: Values | undefined, options?: SelectOption): Values | undefined {
    return row && this.fieldSelector(options)(this.rows.fromRow(row));
  }

  /** The rows to upsert, an entity in a field of one that is there changed rather than replaced. */
  private async changingInside<Result>(
    inputs: readonly Values[],
    write: (storage: SqlStorage, changed: readonly Values[]) => Promise<Result>,
  ): Promise<Result> {
    const ids = inputs.filter((input) => this.key.idOf(input) !== undefined && this.rows.lifecycle.needsStored(input)).map((input) => this.key.textOfRow(input));
    if (ids.length === 0) return write(this, inputs);
    if (this.host.transacts && !this.db.isTransaction) return this.inTransaction((storage) => storage.changingInside(inputs, write));

    const stored = this.db.isTransaction ? await this.lockAll(ids) : await this.findByKeys(ids);

    return write(this, inputs.map((input) => {
      const known = this.key.idOf(input) === undefined ? undefined : stored.get(this.key.textOfRow(input));

      return known ? this.rows.lifecycle.upsert(input, known) : input;
    }));
  }

  private async lockAll(ids: readonly string[]): Promise<ReadonlyMap<string, Values>> {
    const locked = new Map<string, Values>();
    for (const slice of Slices.cut([...ids], this.dialect.maxBindings)) {
      for (const [key, data] of await this.locks.acquire(this.db, slice)) locked.set(key, data);
    }

    return locked;
  }

  private inTransaction<Result>(work: (storage: SqlStorage) => Promise<Result>): Promise<Result> {
    return this.db.transaction().execute((transaction) => work(this.within(transaction)));
  }

  /** One INSERT, each row answered as the engine keeps it. */
  private async insert(rows: Values[]): Promise<Values[]> {
    const insert = this.db.insertInto(this.table.name).values(rows.map((data) => this.rows.toRow(data)));
    if (!this.dialect.returnsRows) {
      await this.translateErrors(() => insert.execute());
      const read: Values[] = [];
      for (const data of rows) read.push(await this.reread(data) ?? data);

      return read;
    }

    const writtenRows = (await this.translateErrors(() => insert.returningAll().execute())).map((row) => this.rows.fromRow(row));
    if (this.key.field === undefined) return rows.length === 1 ? writtenRows : rows;
    const byKey = new Map(writtenRows.map((data) => [this.key.textOfRow(data), data]));

    return rows.map((data) => byKey.get(this.key.textOfRow(data)) ?? data);
  }

  private async reread(data: Values): Promise<Values | undefined> {
    const id = this.key.idOf(data);
    const row = id !== undefined && await this.key.where(this.selectAll(), id).executeTakeFirst();

    return row ? this.rows.fromRow(row) : undefined;
  }

  /** Each row held, then written with what `change` computes from it. */
  /** One row changed from what it is, on an engine that holds none between a read and a write. */
  private async updateSwapped(id: string, change: Change<Values>, options?: SelectOption): Promise<Map<string, Values>> {
    const selectView = this.fieldSelector();
    const written = await this.translateErrors(() => this.swap.run(this.db, id, async (data) => this.rows.toRow(this.rows.lifecycle.update(await change(selectView(data)), data))));
    if (written === 'missing') return this.refuseMissing(id);
    if (written === 'contended') throw new ConflictError(`Other writes kept changing this row of ${this.table.name}; try again.`);

    return new Map([[String(id), this.fieldSelector(options)(written)]]);
  }

  private async updateLocked(ids: readonly string[], change: Change<Values>, options?: SelectOption): Promise<Map<string, Values>> {
    if (!this.db.isTransaction && !this.host.transacts && ids.length === 1) return this.updateSwapped(ids[0]!, change, options);
    if (!this.db.isTransaction) return this.inTransaction((storage) => storage.updateLocked(ids, change, options));

    const lockedRows = await this.translateErrors(() => this.locks.acquire(this.db, ids));
    const missingId = ids.find((id) => !lockedRows.has(String(id)));
    if (missingId !== undefined) this.refuseMissing(missingId);

    const patches = new Map<string, Values>();
    const selectView = this.fieldSelector();
    for (const id of ids) {
      const key = String(id);
      patches.set(key, this.rows.toRow(this.rows.lifecycle.update(await change(selectView(lockedRows.get(key)!)), lockedRows.get(key)!)));
    }
    const writtenRows = await this.writeAll(ids, patches);
    const selectFields = this.fieldSelector(options);

    return new Map([...writtenRows].map(([key, data]) => [key, selectFields(data)]));
  }

  private async writeAll(ids: readonly string[], patches: ReadonlyMap<string, Values>): Promise<Map<string, Values>> {
    if (this.dialect.updatesFromValues && this.batchUpdate.supports(patches)) {
      const rows = await this.translateErrors(() => this.batchUpdate.run(this.db, patches));

      return new Map(rows.map((row) => this.rows.fromRow(row)).map((data) => [this.key.textOfRow(data), data]));
    }

    const writtenRows = new Map<string, Values>();
    for (const id of ids) {
      const key = String(id);
      writtenRows.set(key, (await this.write(id, patches.get(key)!))!);
    }

    return writtenRows;
  }

  /** One row changed and read back; a change of nothing only reads it. */
  private async write(id: string, row: Values): Promise<Values | undefined> {
    const readBack = async (): Promise<Values | undefined> => this.key.where(this.selectAll(), id).executeTakeFirst();
    if (Object.keys(row).length === 0) return this.toEntity(await readBack());

    const update = this.key.where(this.db.updateTable(this.table.name).set(row) as any, id);
    if (this.dialect.returnsRows) return this.toEntity(await this.translateErrors(() => update.returningAll().executeTakeFirst()));
    await this.translateErrors(() => update.execute());

    return this.toEntity(await readBack());
  }

  private toEntity(row: Values | undefined): Values | undefined {
    return row && this.rows.fromRow(row);
  }

  private refuseMissing(id: string): never {
    throw new NotFoundError(`No row in ${this.table.name} for ${JSON.stringify(id)}.`);
  }

  /** Says what the engine refused of a write as a conflict its caller can act on. */
  private async translateErrors<Result>(write: () => Promise<Result>): Promise<Result> {
    try {
      return await write();
    } catch (cause) {
      if (this.dialect.isContention(cause)) {
        throw new ConflictError(`Another write held these rows of ${this.table.name}; try again.`, { cause });
      }
      if (this.dialect.isReferenceViolation(cause)) throw new BrokenReferenceError(this.table.name, { cause });
      if (!this.dialect.isUniqueViolation(cause)) throw cause;
      throw new ConflictError(`A row with these values already exists in ${this.table.name}.`, { cause });
    }
  }
}
