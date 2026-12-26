import type { SchemaView, Shape } from '@fougere/schema';
import type { ListOptions } from './ListOptions.js';
import type { ListResult } from './ListResult.js';
import type { SelectOption } from './SelectOption.js';
import type { Change } from './Change.js';
import type { QueriedTable } from './QueriedTable.js';
import type { QueriedEntities } from './FougereClient.js';

/** The scalar shape of each list option, absent for criteria and schema views. */
export const LIST_OPTION_SHAPES: Readonly<Record<string, Shape | undefined>> = {
  limit: { type: 'integer' },
  offset: { type: 'integer' },
  page: { type: 'integer' },
  after: { type: 'string' },
  orderBy: { type: 'string' },
  order: { type: 'string', enum: ['asc', 'desc'] },
  count: { type: 'boolean' },
  where: undefined,
  select: undefined,
} satisfies Record<keyof (ListOptions & SelectOption), Shape | undefined>;

/** The keys `list()` answers to, checked against `ListOptions` so neither can drift. */
export const LIST_OPTION_KEYS = Object.keys(LIST_OPTION_SHAPES);

/** Per-entity storage — scoped CRUD operations on a single entity type. */
export interface Storage<T = Record<string, unknown>> {
  list(options?: ListOptions & SelectOption): Promise<ListResult<T>>;
  findById(id: string, options?: SelectOption): Promise<T | undefined>;
  /**
   * Reads by criteria.
   * Ex: `findBy({ email })`, `findAllBy({ orderId })`.
   */
  findBy(criteria: Partial<T> | Record<string, unknown>, options?: SelectOption): Promise<T | undefined>;
  findAllBy(criteria: Partial<T> | Record<string, unknown>, options?: SelectOption): Promise<T[]>;
  /** Reads a set of rows by their key, in one go. */
  findByKeys(ids: readonly string[], options?: SelectOption): Promise<Map<string, T>>;
  /** The dual of `findByKeys`: many rows per key, not one. */
  findAllByKeys(field: string, keys: readonly string[], options?: SelectOption): Promise<Map<string, T[]>>;
  create(input: Partial<T>, options?: SelectOption): Promise<T>;
  /** Several rows in one statement, answered in the order they were given. */
  createAll(inputs: readonly Partial<T>[], options?: SelectOption): Promise<T[]>;
  /** Write the row, or make the existing one look like this — one statement. */
  upsert(input: Partial<T>, options?: SelectOption): Promise<T>;
  /** A whole page in one statement — what an import writes through. */
  upsertAll(inputs: readonly Partial<T>[], options?: SelectOption): Promise<number>;
  /**
   * Writes these values, or the ones `change` computes from the row, with no other write in between.
   * Ex: `update(id, (row) => ({ stock: row.stock - 1 }))`.
   */
  update(id: string, input: Partial<T> | Change<T>, options?: SelectOption): Promise<T>;
  /** `update(id, change)` over a set of rows, all held at once; a missing key refuses them all. */
  updateByKeys(ids: readonly string[], change: Change<T>, options?: SelectOption): Promise<Map<string, T>>;
  delete(id: string): Promise<boolean>;
  /** Returns a scoped storage that restricts all read results to the fields of the given schema. */
  output(schema: SchemaView): Storage<T>;
  /** What an engine that takes queries answers over these tables; absent where rows are only held. */
  query?(tables: Record<string, QueriedTable>): unknown;
}

const BEHIND = Symbol('fougere.storage.behind');

/**
 * A storage standing in front of another: the base a wrapper extends, forwarding what it does not override.
 * Ex: `class Audit extends Storage { constructor(private inner: Storage) { super(inner); } }`.
 *
 * Documented: [storage](https://fougere.dev/docs/extending/source-adapter) and [ports](https://fougere.dev/docs/concepts/port).
 */
export abstract class Storage<T = Record<string, unknown>> {
  constructor(inner: Storage<T>) {
    (this as Record<symbol, unknown>)[BEHIND] = inner;
  }

  list(options?: ListOptions & SelectOption): Promise<ListResult<T>> { return Storage.behind<T>(this).list(options); }
  findById(id: string, options?: SelectOption): Promise<T | undefined> { return Storage.behind<T>(this).findById(id, options); }
  findBy(criteria: Partial<T> | Record<string, unknown>, options?: SelectOption): Promise<T | undefined> {
    return Storage.behind<T>(this).findBy(criteria, options);
  }
  findAllBy(criteria: Partial<T> | Record<string, unknown>, options?: SelectOption): Promise<T[]> {
    return Storage.behind<T>(this).findAllBy(criteria, options);
  }
  findByKeys(ids: readonly string[], options?: SelectOption): Promise<Map<string, T>> {
    return Storage.behind<T>(this).findByKeys(ids, options);
  }
  findAllByKeys(field: string, keys: readonly string[], options?: SelectOption): Promise<Map<string, T[]>> {
    return Storage.behind<T>(this).findAllByKeys(field, keys, options);
  }
  create(input: Partial<T>, options?: SelectOption): Promise<T> { return Storage.behind<T>(this).create(input, options); }
  createAll(inputs: readonly Partial<T>[], options?: SelectOption): Promise<T[]> { return Storage.behind<T>(this).createAll(inputs, options); }
  upsert(input: Partial<T>, options?: SelectOption): Promise<T> { return Storage.behind<T>(this).upsert(input, options); }
  upsertAll(inputs: readonly Partial<T>[], options?: SelectOption): Promise<number> {
    return Storage.behind<T>(this).upsertAll(inputs, options);
  }
  update(id: string, input: Partial<T> | Change<T>, options?: SelectOption): Promise<T> {
    return Storage.behind<T>(this).update(id, input, options);
  }
  updateByKeys(ids: readonly string[], change: Change<T>, options?: SelectOption): Promise<Map<string, T>> {
    return Storage.behind<T>(this).updateByKeys(ids, change, options);
  }
  delete(id: string): Promise<boolean> { return Storage.behind<T>(this).delete(id); }
  output(schema: SchemaView): Storage<T> { return Storage.behind<T>(this).output(schema); }
  /** What this storage wraps — the Kysely instance for the SQL one, something else elsewhere. */
  client(entities?: QueriedEntities): unknown { return Storage.behind<T>(this).client(entities); }

  private static behind<T>(wrapper: object): Storage<T> {
    return (wrapper as Record<symbol, unknown>)[BEHIND] as Storage<T>;
  }
}
