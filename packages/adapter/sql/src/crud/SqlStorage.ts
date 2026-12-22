import { Lifecycle, Role, UUID_GENERATORS, applyCreate, applyUpdate, type Field, type Fields, type SchemaView } from '@fougere/schema';
import { sql, type Kysely } from 'kysely';
import { isKeyed, toTable, toTableName, type TableDef } from '../table/TableDef.js';
import { columnTypeFor, resolveDialect, type Dialect } from '../dialect/Dialect.js';
import type { DialectName } from '../dialect/DialectName.js';
import { comparisonOf, comparisonsIn, ErrorCode, FougereError, isChange, pagesByKey, Turns, type Change, type Comparison } from '@fougere/core/contract';
import { codecsOf, type ValueCodec } from '../values.js';
import type { QueriedTable } from '@fougere/core';
import { NamedTables } from '../query/NamedTables.js';
import type { StorageFactoryOptions } from './StorageFactoryOptions.js';

type Where<Q> = { where(...args: any[]): Q };

interface ListOptions {
  limit?: number;
  offset?: number;
  page?: number;
  after?: string;
  orderBy?: string;
  order?: 'asc' | 'desc';
  count?: boolean;
}

interface ListResult<T> extends Array<T> {
  total?: number;
  endCursor?: string;
  hasMore?: boolean;
}

interface SelectOption {
  select?: SchemaView;
}

interface PrimaryKeyInfo {
  names: string[];
  isComposite: boolean;
}

function analyzeFields(entity: SchemaView): { pk: PrimaryKeyInfo } {
  const pkNames = Object.entries(entity.getFields())
    .filter(([, field]) => Role.of(field).isPrimary())
    .map(([name]) => name);

  return { pk: { names: pkNames, isComposite: pkNames.length > 1 } };
}

function referencesUuids(field: Field | undefined): boolean {
  if (!field || !Role.of(field).isReference()) return false;
  const target = Role.of(field).target as Partial<SchemaView> | undefined;
  const key = target?.getFields && Object.values(target.getFields()).find((one) => Role.of(one).isPrimary());
  const generator = key && Lifecycle.of(key).generator();

  return generator !== undefined && UUID_GENERATORS.has(generator);
}

function chunks<T>(values: T[], size: number): T[][] {
  if (values.length <= size) return [values];
  const out: T[][] = [];
  for (let i = 0; i < values.length; i += size) out.push(values.slice(i, i + size));

  return out;
}

const UNBOUNDED = 1_000_000_000;

function pick<T extends Record<string, unknown>>(obj: T, keys: Set<string>): T {
  const result: Record<string, unknown> = {};
  for (const key of keys) if (key in obj) result[key] = obj[key];

  return result as T;
}

function pickList<T extends Record<string, unknown>>(list: ListResult<T>, keys: Set<string>): ListResult<T> {
  const result = list.map((item) => pick(item, keys)) as ListResult<T>;
  result.total = list.total;
  result.endCursor = list.endCursor;
  result.hasMore = list.hasMore;

  return result;
}

export class SqlStorage {
  private table: TableDef;
  private pk: PrimaryKeyInfo;
  private fields: Fields;
  private selectFields?: Set<string>;
  private toColumn = new Map<string, string>();
  private toField = new Map<string, string>();
  private codecs: Map<string, ValueCodec>;

  private dialect: Dialect;
  private maxBindings: number;
  private turns = new Turns();
  private tableNameOf: (name: string) => string = toTableName;
  private readonly live: { types?: Promise<Map<string, string>> } = {};
  private static held = new WeakMap<object, Set<string>>();
  private uuids = new Set<string>();
  private upsertClause: 'on conflict' | 'on duplicate key' | false;

  constructor(
    private db: Kysely<any>,
    entity: SchemaView,
    tableName: string,
    selectFields?: Set<string>,
    dialect: DialectName = 'sqlite',
  ) {
    const resolved = resolveDialect(dialect);
    this.dialect = resolved;
    this.maxBindings = resolved.maxBindings;
    this.upsertClause = resolved.upsert;
    this.table = toTable(tableName, entity);
    for (const column of this.table.columns) {
      this.toColumn.set(column.field, column.name);
      this.toField.set(column.name, column.field);
    }
    this.codecs = codecsOf(this.table.columns);
    for (const column of this.table.columns) {
      const typed = { ...column, uuid: column.uuid || referencesUuids(entity.getFields()[column.field]) };
      if (columnTypeFor(resolved, typed, isKeyed(this.table, column)) === 'uuid') this.uuids.add(column.field);
    }
    this.pk = analyzeFields(entity).pk;
    this.fields = entity.getFields();
    this.selectFields = selectFields;
  }

  /** The Kysely instance this storage wraps — no validator sits behind it. */
  client(): Kysely<any> {
    return this.db;
  }

  /** A read-only Kysely over these tables, each under the name it was given. */
  query(tables: Record<string, QueriedTable>): Pick<Kysely<any>, 'selectFrom'> {
    const read = Object.entries(tables).map(([alias, { name, schema }]) => {
      const { name: table, columns } = toTable(this.tableNameOf(name), schema);

      return [alias, this.db.selectFrom(table).select(columns.map((column) => column.name)).toOperationNode()] as const;
    });
    const db = this.db.withPlugin(NamedTables.plugin(new Map(read)));

    return { selectFrom: db.selectFrom.bind(db) as Kysely<any>['selectFrom'] };
  }

  /** Returns a scoped storage that restricts all read results to the fields of the given schema. */
  output(schema: SchemaView): SqlStorage {
    const scoped = Object.create(this) as SqlStorage;
    scoped.selectFields = new Set(Object.keys(schema.getFields()));

    return scoped;
  }

  private resolveSelect(options?: SelectOption): Set<string> | undefined {
    if (options?.select) return new Set(Object.keys(options.select.getFields()));

    return this.selectFields;
  }

  private column(field: string): string {
    return this.toColumn.get(field) ?? field;
  }

  private write(field: string, value: unknown): unknown {
    return this.codecs.get(field)?.write(value) ?? value;
  }

  private toRow(data: Record<string, unknown>): Record<string, unknown> {
    const row: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) row[this.column(key)] = this.write(key, value);

    return row;
  }

  private fromRow(row: Record<string, unknown>): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      const field = this.toField.get(key);
      if (field === undefined) continue;
      data[field] = this.codecs.get(field)?.read(value) ?? value;
    }

    return data;
  }

  private sought(field: string, value: unknown): unknown {
    if (this.uuids.has(field) && !(typeof value === 'string' && SqlStorage.UUID.test(value))) return SqlStorage.NIL;

    return this.write(field, value);
  }

  private static readonly UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  private static readonly NIL = '00000000-0000-0000-0000-000000000000';

  private wherePk<Q extends { where(a: any, b: any, c: any): Q }>(query: Q, id: string | Record<string, unknown>): Q {
    if (this.pk.isComposite) {
      const composite = id as Record<string, unknown>;

      return this.pk.names.reduce((q, name) => q.where(this.column(name), '=', this.sought(name, composite[name])), query);
    }
    const name = this.pk.names[0]!;

    return query.where(this.column(name), '=', this.sought(name, id));
  }

  private whereAll<Q extends Where<Q>>(query: Q, criteria: Record<string, unknown>): Q {
    return Object.entries(criteria).reduce((q, [key, value]) => {
      const comparison = comparisonOf(this.fields[key], value);
      if (comparison) return this.compared(q, key, comparison);

      return this.among(q, key, Array.isArray(value) ? value : [value], 'in');
    }, query);
  }

  /** Whether a column holds one of these values, or none of them when `not in` — `null` read as a value, as JavaScript does. */
  private among<Q extends Where<Q>>(query: Q, key: string, values: readonly unknown[], operator: 'in' | 'not in'): Q {
    const column = this.column(key);
    const held = [...new Set(values.filter((value) => value !== null && value !== undefined))].map((value) => this.sought(key, value));
    const empty = values.length > held.length;
    if (operator === 'in') {
      return query.where((eb: any) => eb.or([...(held.length ? [eb(column, 'in', held)] : []), ...(empty ? [eb(column, 'is', null)] : [])]));
    }

    return query.where((eb: any) => (empty
      ? eb.and([eb(column, 'is not', null), ...(held.length ? [eb(column, 'not in', held)] : [])])
      : eb.or([eb(column, 'is', null), ...(held.length ? [eb(column, 'not in', held)] : [])])));
  }

  private compared<Q extends Where<Q>>(
    query: Q,
    key: string,
    comparison: Comparison,
  ): Q {
    const column = this.column(key);
    const bound = (value: unknown) => this.sought(key, value);

    return comparisonsIn(comparison).reduce((q, [name, value]) => {
      switch (name) {
        case 'gte': return q.where(column, '>=', bound(value));
        case 'lte': return q.where(column, '<=', bound(value));
        case 'gt': return q.where(column, '>', bound(value));
        case 'lt': return q.where(column, '<', bound(value));
        case 'ne': return this.among(q, key, [value], 'not in');
        case 'contains': return q.where(sql`${sql.ref(column)} like ${`%${String(value).replace(/[!%_]/g, '!$&')}%`} escape '!'`);
        case 'notIn': return (value as readonly unknown[]).length ? this.among(q, key, value as readonly unknown[], 'not in') : q;
        case 'isNull': return q.where(column, value ? 'is' : 'is not', null);
        case 'between': {
          const [low, high] = value as [unknown, unknown];

          return q.where(column, '>=', bound(low)).where(column, '<=', bound(high));
        }
      }
    }, query);
  }

  async list(options?: ListOptions & SelectOption & { where?: Record<string, unknown> }): Promise<ListResult<Record<string, unknown>>> {
    const rows = (await this.pageQuery(options).execute()).map((row: any) => this.fromRow(row));
    const result = this.paged(rows, options);

    if (options?.count) result.total = await this.matching(options.where);

    const sel = this.resolveSelect(options);

    return sel ? pickList(result, sel) : result;
  }

  private pageQuery(options?: ListOptions & { where?: Record<string, unknown> }) {
    let query = this.db.selectFrom(this.table.name).selectAll();

    if (options?.where) {
      this.refuseOversized(options.where, 'list');
      query = this.whereAll(query as any, options.where) as any;
    }

    if (options?.after) query = query.where(this.column(this.pk.names[0]!), '>', options.after);
    if (pagesByKey(options)) query = query.orderBy(this.column(this.pk.names[0]!), 'asc');
    if (options?.orderBy) {
      query = query.orderBy(this.column(options.orderBy), options.order === 'desc' ? 'desc' : 'asc');
    }

    const limit = options?.limit;
    const offset = options?.page !== undefined && limit !== undefined
      ? (options.page - 1) * limit
      : options?.offset;

    return this.sliced(query, limit === undefined ? undefined : limit + 1, offset ?? 0);
  }

  private sliced<Q>(query: Q, count: number | undefined, offset = 0): Q {
    if (count === undefined && offset === 0) return query;
    let sliced = query as any;
    if (this.dialect.paging === 'fetch') {
      if (sliced.toOperationNode().orderBy === undefined) sliced = sliced.orderBy(sql`(select null)`);
      sliced = sliced.offset(offset);

      return count === undefined ? sliced : sliced.fetch(count);
    }
    sliced = sliced.limit(count ?? UNBOUNDED);

    return offset === 0 ? sliced : sliced.offset(offset);
  }

  private paged(rows: Record<string, unknown>[], options?: ListOptions): ListResult<Record<string, unknown>> {
    const limit = options?.limit;
    const hasMore = limit !== undefined && rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;
    const result = data as ListResult<Record<string, unknown>>;
    result.hasMore = hasMore;

    if (pagesByKey(options) && data.length > 0) result.endCursor = String(data[data.length - 1]![this.pk.names[0]!] ?? '');

    return result;
  }

  private async matching(where?: Record<string, unknown>): Promise<number> {
    let counting = this.db.selectFrom(this.table.name).select((eb: any) => eb.fn.countAll().as('count'));
    if (where) counting = this.whereAll(counting as any, where) as any;
    const row = await counting.executeTakeFirst();

    return Number((row as any)?.count ?? 0);
  }

  /** Reads a set of rows by key in one query. */
  async findByKeys(ids: readonly string[], options?: SelectOption): Promise<Map<string, Record<string, unknown>>> {
    if (this.pk.isComposite) {
      throw new Error(`${this.table.name}.findByKeys: the primary key is composite (${this.pk.names.join(', ')}) — read them one by one, or filter with \`findAllBy\`.`);
    }
    if (ids.length === 0) return new Map();
    const name = this.pk.names[0]!;
    const sel = this.resolveSelect(options);
    const found = new Map<string, Record<string, unknown>>();
    for (const slice of chunks([...new Set(ids)], this.maxBindings)) {
      const rows = await this.db
        .selectFrom(this.table.name)
        .selectAll()
        .where(this.column(name), 'in', slice.map((id) => this.sought(name, id)))
        .execute();
      for (const row of rows as any[]) {
        const data = this.fromRow(row);
        found.set(String(data[name]), sel ? pick(data, sel) : data);
      }
    }

    return found;
  }

  /** The other direction of a relation, in one query — see the port's `findAllByKeys`. */
  async findAllByKeys(
    field: string,
    keys: readonly string[],
    options?: SelectOption,
  ): Promise<Map<string, Record<string, unknown>[]>> {
    const grouped = new Map<string, Record<string, unknown>[]>();
    if (keys.length === 0) return grouped;
    const rows = await this.findAllBy({ [field]: [...keys] }, options);
    for (const row of rows) {
      const key = String(row[field]);
      const bucket = grouped.get(key);
      if (bucket) bucket.push(row); else grouped.set(key, [row]);
    }

    return grouped;
  }

  /** Write the row, or make the existing one look like this — one statement. */
  async upsert(input: Record<string, unknown>, options?: SelectOption): Promise<Record<string, unknown>> {
    if (this.upsertClause === false) {
      throw new Error(
        `${this.table.name}.upsert() is not supported on this database. Use findById, then create or update `
        + '(the two steps are not atomic).',
      );
    }
    const data = applyCreate(this.fields, applyUpdate(this.fields, input));
    const replaced = this.toRow(applyUpdate(this.fields, input));

    await this.onExisting(this.db.insertInto(this.table.name).values(this.toRow(data)), replaced).execute();

    const id = this.pk.isComposite
      ? Object.fromEntries(this.pk.names.map((n) => [n, data[n]]))
      : (data[this.pk.names[0]!] as string);

    return (await this.findById(id as never, options))!;
  }

  /** Upsert a whole page in one statement — what an import writes through. */
  async upsertAll(inputs: readonly Record<string, unknown>[], _options?: SelectOption): Promise<number> {
    if (this.upsertClause === false) {
      throw new Error(
        `${this.table.name}.upsertAll() is not supported on this database. Write the rows one by one `
        + 'with create or update (not atomic).',
      );
    }
    if (inputs.length === 0) return 0;

    const pages = new Map<string, { replaced: string[]; rows: Record<string, unknown>[] }>();
    for (const input of inputs) {
      const replaced = Object.keys(this.toRow(applyUpdate(this.fields, input))).sort();
      const page = pages.get(replaced.join()) ?? pages.set(replaced.join(), { replaced, rows: [] }).get(replaced.join())!;
      page.rows.push(this.toRow(applyCreate(this.fields, applyUpdate(this.fields, input))));
    }

    let written = 0;
    for (const { replaced, rows } of pages.values()) {
      const incoming = Object.fromEntries(replaced.map((column) => [column, this.incoming(column)]));
      const width = new Set(rows.flatMap((row) => Object.keys(row))).size;
      const perStatement = Math.max(1, Math.floor(this.maxBindings / Math.max(1, width)));

      for (const slice of chunks(rows, perStatement)) {
        await this.onExisting(this.db.insertInto(this.table.name).values(slice), incoming).execute();
        written += slice.length;
      }
    }

    return written;
  }

  private incoming(column: string) {
    return this.upsertClause === 'on conflict' ? sql.ref(`excluded.${column}`) : sql`values(${sql.ref(column)})`;
  }

  private onExisting(insert: any, replaced: Record<string, unknown>) {
    const keys = this.pk.names.map((n) => this.column(n));
    const empty = Object.keys(replaced).length === 0;

    if (this.upsertClause === 'on conflict') {
      return insert.onConflict((oc: any) => (empty ? oc.columns(keys).doNothing() : oc.columns(keys).doUpdateSet(replaced)));
    }

    return insert.onDuplicateKeyUpdate(empty ? { [keys[0]!]: sql.ref(keys[0]!) } : replaced);
  }

  private answered(row: Record<string, unknown> | undefined, options?: SelectOption): Record<string, unknown> | undefined {
    if (!row) return undefined;
    const data = this.fromRow(row);
    const sel = this.resolveSelect(options);

    return sel ? pick(data, sel) : data;
  }

  async findById(id: string | Record<string, unknown>, options?: SelectOption): Promise<Record<string, unknown> | undefined> {
    const row = await this.wherePk(this.db.selectFrom(this.table.name).selectAll() as any, id).executeTakeFirst();

    return this.answered(row, options);
  }

  async findBy(criteria: Record<string, unknown>, options?: SelectOption): Promise<Record<string, unknown> | undefined> {
    const row = await this.sliced(this.whereAll(this.db.selectFrom(this.table.name).selectAll() as any, criteria), 1).executeTakeFirst();

    return this.answered(row, options);
  }

  async findAllBy(criteria: Record<string, unknown>, options?: SelectOption): Promise<Record<string, unknown>[]> {
    const sel = this.resolveSelect(options);
    const out: Record<string, unknown>[] = [];
    for (const slice of this.splitCriteria(criteria)) {
      const rows = await this.whereAll(this.db.selectFrom(this.table.name).selectAll() as any, slice).execute();
      for (const row of rows as any[]) {
        const data = this.fromRow(row);
        out.push(sel ? pick(data, sel) : data);
      }
    }

    return out;
  }

  private refuseOversized(criteria: Record<string, unknown>, op: string): void {
    for (const [key, value] of Object.entries(criteria)) {
      if (!Array.isArray(value) || new Set(value).size <= this.maxBindings) continue;
      throw new Error(
        `${this.table.name}.${op}(): \`${key}\` has ${new Set(value).size} values, more than the ${this.maxBindings} `
        + `this database accepts in one query. Use \`findAllByKeys('${key}', keys)\`, which splits them.`,
      );
    }
  }

  private splitCriteria(criteria: Record<string, unknown>): Record<string, unknown>[] {
    const oversized = Object.entries(criteria)
      .filter(([, value]) => Array.isArray(value) && new Set(value).size > this.maxBindings);
    if (oversized.length === 0) return [criteria];
    if (oversized.length > 1) {
      throw new Error(
        `${this.table.name}: ${oversized.map(([key]) => `\`${key}\``).join(' and ')} each have more than `
        + `${this.maxBindings} values. Split one of them yourself before the call.`,
      );
    }
    const [key, values] = oversized[0]!;

    return chunks([...new Set(values as unknown[])], this.maxBindings)
      .map((slice) => ({ ...criteria, [key]: slice }));
  }

  async create(input: Record<string, unknown>, options?: SelectOption): Promise<Record<string, unknown>> {
    const data = applyCreate(this.fields, input);
    const insert = this.db.insertInto(this.table.name).values(this.toRow(data));

    const created = this.dialect.supportsReturning
      ? await this.refusal(() => insert.returningAll().executeTakeFirst()).then((row) => row && this.fromRow(row))
      : await this.refusal(() => insert.execute()).then(() => this.reread(data));
    const result = created ?? data;
    const sel = this.resolveSelect(options);

    return sel ? pick(result, sel) : result;
  }

  /** One INSERT per slice of what a statement may bind, every row answered whole and in the order given. */
  async createAll(inputs: readonly Record<string, unknown>[], options?: SelectOption): Promise<Record<string, unknown>[]> {
    if (inputs.length === 0) return [];
    const data = inputs.map((input) => applyCreate(this.fields, input));
    const perStatement = Math.max(1, Math.floor(this.maxBindings / Math.max(1, this.table.columns.length)));
    const written = new Map<string, Record<string, unknown>>();
    for (const slice of chunks(data, perStatement)) {
      const insert = this.db.insertInto(this.table.name).values(slice.map((row) => this.toRow(row)));
      if (this.dialect.supportsReturning) {
        const rows = await this.refusal(() => insert.returningAll().execute()) as Record<string, unknown>[];
        for (const row of rows) {
          const created = this.fromRow(row);
          written.set(this.keyOf(created), created);
        }
      } else {
        await this.refusal(() => insert.execute());
        for (const row of slice) written.set(this.keyOf(row), (await this.reread(row)) ?? row);
      }
    }
    const sel = this.resolveSelect(options);

    return data.map((row) => {
      const created = written.get(this.keyOf(row)) ?? row;

      return sel ? pick(created, sel) : created;
    });
  }

  private keyOf(row: Record<string, unknown>): string {
    return this.pk.isComposite ? JSON.stringify(this.pk.names.map((name) => row[name])) : String(row[this.pk.names[0]!]);
  }

  async update(
    id: string | Record<string, unknown>,
    input: Record<string, unknown> | Change<Record<string, unknown>>,
    options?: SelectOption,
  ): Promise<Record<string, unknown>> {
    if (isChange(input)) return this.changed(id, input, options);

    const updated = await this.writtenRow(id, this.toRow(applyUpdate(this.fields, input)));
    if (!updated) throw new FougereError({ code: ErrorCode.NOT_FOUND, message: `No row in ${this.table.name} for ${JSON.stringify(id)}.` });
    const sel = this.resolveSelect(options);

    return sel ? pick(updated, sel) : updated;
  }

  private async reread(data: Record<string, unknown>): Promise<Record<string, unknown> | undefined> {
    const id = this.pk.isComposite
      ? Object.fromEntries(this.pk.names.map((name) => [name, data[name]]))
      : (data[this.pk.names[0]!] as string | undefined);

    return id === undefined ? undefined : this.findById(id);
  }

  private async changed(
    id: string | Record<string, unknown>,
    change: Change<Record<string, unknown>>,
    options?: SelectOption,
  ): Promise<Record<string, unknown>> {
    if (!this.db.isTransaction) {
      return this.db.transaction().execute((transaction) => this.within(transaction).changed(id, change, options));
    }

    const current = await this.inTurn([String(id)], () => this.refusal(() => this.locked(id)));
    if (!current) throw new FougereError({ code: ErrorCode.NOT_FOUND, message: `No row in ${this.table.name} for ${JSON.stringify(id)}.` });
    const shown = this.selectFields ? pick(current, this.selectFields) : current;

    return this.update(id, await change(shown), options);
  }

  /** `changed` over a set: every row held by one statement, in key order, before any is written. */
  async updateByKeys(
    ids: readonly string[],
    change: Change<Record<string, unknown>>,
    options?: SelectOption,
  ): Promise<Map<string, Record<string, unknown>>> {
    if (this.pk.isComposite) {
      throw new Error(`${this.table.name}.updateByKeys: the primary key is composite (${this.pk.names.join(', ')}) — update them one by one.`);
    }
    if (!this.db.isTransaction) {
      return this.db.transaction().execute((transaction) => this.within(transaction).updateByKeys(ids, change, options));
    }

    const keys = [...new Set(ids)].sort();
    const held = await this.inTurn(keys, () => this.refusal(() => this.lockedAll(keys)));
    const absent = keys.find((key) => !held.has(key));
    if (absent !== undefined) {
      throw new FougereError({ code: ErrorCode.NOT_FOUND, message: `No row in ${this.table.name} for ${JSON.stringify(absent)}.` });
    }

    const patches: [string, Record<string, unknown>][] = [];
    for (const key of keys) {
      const current = held.get(key)!;
      const shown = this.selectFields ? pick(current, this.selectFields) : current;
      patches.push([key, this.toRow(applyUpdate(this.fields, await change(shown)))]);
    }
    const together = await this.refusal(() => this.writtenTogether(patches));
    const written = together.size > 0 ? together : await this.writtenOneByOne(patches);
    const sel = this.resolveSelect(options);

    return new Map([...written].map(([key, row]) => [key, sel ? pick(row, sel) : row]));
  }

  private async columnTypes(): Promise<Map<string, string>> {
    const { rows } = await sql<{ name: string; type: string }>`
      select a.attname as name, format_type(a.atttypid, a.atttypmod) as type
      from pg_attribute a
      where a.attrelid = to_regclass(${sql.lit(`"${this.table.name}"`)}) and a.attnum > 0 and not a.attisdropped`.execute(this.db);

    return new Map(rows.map((row) => [row.name, row.type]));
  }

  /** One row changed and read back; a change of nothing only reads it. */
  private async writtenRow(id: string | Record<string, unknown>, row: Record<string, unknown>): Promise<Record<string, unknown> | undefined> {
    if (Object.keys(row).length === 0) return this.findById(id);

    const write = this.wherePk(this.db.updateTable(this.table.name).set(row) as any, id);
    if (!this.dialect.supportsReturning) return this.refusal(() => write.execute()).then(() => this.findById(id));

    return this.refusal(() => write.returningAll().executeTakeFirst()).then((found: any) => found && this.fromRow(found));
  }

  private async writtenOneByOne(patches: [string, Record<string, unknown>][]): Promise<Map<string, Record<string, unknown>>> {
    const written = new Map<string, Record<string, unknown>>();
    for (const [key, row] of patches) written.set(key, (await this.writtenRow(key, row))!);

    return written;
  }

  private async writtenTogether(patches: [string, Record<string, unknown>][]): Promise<Map<string, Record<string, unknown>>> {
    const columns = Object.keys(patches[0]?.[1] ?? {});
    const same = patches.every(([, row]) => Object.keys(row).length === columns.length && columns.every((name) => name in row));
    if (this.dialect.name !== 'pg' || patches.length < 2 || columns.length === 0 || !same) return new Map();

    const key = this.column(this.pk.names[0]!);
    const names = [key, ...columns];
    const types = await (this.live.types ??= this.columnTypes());
    const typeOf = (name: string) => sql.raw(types.get(name) ?? 'text');
    const values = patches.map(([id, row]) => {
      const cells = names.map((name) => sql`${name === key ? this.sought(this.pk.names[0]!, id) : row[name]}::${typeOf(name)}`);

      return sql`(${sql.join(cells)})`;
    });
    const statement = sql<Record<string, unknown>>`
      update ${sql.table(this.table.name)} as "t"
      set ${sql.join(columns.map((name) => sql`${sql.ref(name)} = ${sql.ref(`v.${name}`)}`))}
      from (values ${sql.join(values)}) as "v" (${sql.join(names.map((name) => sql.ref(name)))})
      where ${sql.ref(`t.${key}`)} = ${sql.ref(`v.${key}`)}
      returning "t".*`;
    const { rows } = await statement.execute(this.db);

    return new Map(rows.map((row) => {
      const data = this.fromRow(row);

      return [this.keyOf(data), data];
    }));
  }

  private inTurn<R>(keys: readonly string[], lock: () => Promise<R>): Promise<R> {
    const mine = SqlStorage.held.get(this.db) ?? new Set<string>();
    SqlStorage.held.set(this.db, mine);
    const waiting = keys.filter((key) => !mine.has(`${this.table.name} ${key}`));

    return this.turns.takeAll(waiting, async () => {
      try {
        return await lock();
      } finally {
        for (const key of waiting) mine.add(`${this.table.name} ${key}`);
      }
    });
  }

  private async lockedAll(keys: readonly string[]): Promise<Map<string, Record<string, unknown>>> {
    const name = this.pk.names[0]!;
    const column = this.column(name);
    const sought = keys.map((key) => this.sought(name, key));
    const read = this.db.selectFrom(this.table.name).selectAll().where(column, 'in', sought).orderBy(column);
    if (this.dialect.rowLock === 'touch') {
      await this.db.updateTable(this.table.name).set({ [column]: sql.ref(column) }).where(column, 'in', sought).execute();
    }
    const rows = this.dialect.rowLock === 'for update' ? await read.forUpdate().execute() : await read.execute();
    const held = new Map<string, Record<string, unknown>>();
    for (const row of rows as Record<string, unknown>[]) {
      const data = this.fromRow(row);
      held.set(String(data[name]), data);
    }

    return held;
  }

  private async locked(id: string | Record<string, unknown>): Promise<Record<string, unknown> | undefined> {
    const read = this.wherePk(this.db.selectFrom(this.table.name).selectAll() as any, id);
    if (this.dialect.rowLock === 'for update') {
      const row = await read.forUpdate().executeTakeFirst();

      return row && this.fromRow(row);
    }

    const key = this.column(this.pk.names[0]!);
    await this.wherePk(this.db.updateTable(this.table.name).set({ [key]: sql.ref(key) }) as any, id).execute();
    const row = await read.executeTakeFirst();

    return row && this.fromRow(row);
  }

  within(db: Kysely<any>, tableNameOf = this.tableNameOf): SqlStorage {
    const bound = Object.create(this) as SqlStorage;
    bound.db = db;
    bound.tableNameOf = tableNameOf;

    return bound;
  }

  private async refusal<R>(write: () => Promise<R>): Promise<R> {
    try {
      return await write();
    } catch (cause) {
      if (this.dialect.isContention(cause)) {
        throw new FougereError({
          code: ErrorCode.CONFLICT,
          message: `Another write held these rows of ${this.table.name}; try again.`,
          cause,
        });
      }
      if (!this.dialect.isUniqueViolation(cause)) throw cause;
      throw new FougereError({
        code: ErrorCode.CONFLICT,
        message: `A row with these values already exists in ${this.table.name}.`,
        cause,
      });
    }
  }

  async delete(id: string | Record<string, unknown>): Promise<boolean> {
    const before = await this.findById(id);
    if (!before) return false;
    await this.wherePk(this.db.deleteFrom(this.table.name) as any, id).execute();

    return true;
  }
}

const built = new WeakMap<SchemaView, Map<string, SqlStorage>>();

function storageOf(db: Kysely<any>, entity: SchemaView, tableName: string, dialect: DialectName, resolve: (name: string) => string): SqlStorage {
  const byTable = built.get(entity) ?? new Map<string, SqlStorage>();
  built.set(entity, byTable);
  const key = `${dialect} ${tableName}`;
  const storage = byTable.get(key) ?? new SqlStorage(db, entity, tableName, undefined, dialect);
  byTable.set(key, storage);

  return storage.within(db, resolve);
}

/** Create a StorageFactory backed by Kysely — same call shape on every engine. */
export function createStorageFactory(db: Kysely<any>, options?: StorageFactoryOptions, dialect: DialectName = 'sqlite') {
  const resolve = options?.tableName ?? toTableName;

  return (entity: SchemaView, name: string) => storageOf(db, entity, resolve(name), dialect, resolve);
}
