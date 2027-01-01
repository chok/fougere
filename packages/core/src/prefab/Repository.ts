import type { Create, Insert, Primary, SchemaView, Update } from '@fougere/schema';
import type { ListOptions } from '../storage/ListOptions.js';
import type { ListResult } from '../storage/ListResult.js';
import type { Change } from '../storage/Change.js';
import type { OutputOf } from './OutputOf.js';
import type { ClientOf, QueriedEntities } from '../storage/FougereClient.js';
import type { Storage } from '../storage/Storage.js';

type Rows<A, B, C, D> = [
  Storage<A>,
  ...([B] extends [never] ? [] : [Storage<B>]),
  ...([C] extends [never] ? [] : [Storage<C>]),
  ...([D] extends [never] ? [] : [Storage<D>]),
];

/**
 * The rows of an entity, as the classes of a frond reach them; of several, an aggregate whose rows are written together.
 * Ex: `Repository<Account, Ledger>` owns both tables and forwards nothing.
 *
 * Documented: [repositories](https://fougere.dev/docs/concepts/repository).
 */
export abstract class Repository<A, B = never, C = never, D = never> {
  /** Each entity's rows, in the order the type arguments name them — what an aggregate writes through. */
  protected readonly storages: Rows<A, B, C, D>;

  constructor(...storages: Rows<A, B, C, D>) {
    this.storages = storages;
  }

  list(options?: ListOptions): Promise<ListResult<A>> {
    return this.one().list(options);
  }
  findById(id: string | Primary<A>): Promise<A | undefined> {
    return this.one().findById(id as string);
  }
  findBy(criteria: Partial<A> | Record<string, unknown>): Promise<A | undefined> {
    return this.one().findBy(criteria);
  }
  findAllBy(criteria: Partial<A> | Record<string, unknown>): Promise<A[]> {
    return this.one().findAllBy(criteria);
  }
  findByKeys(ids: readonly string[]): Promise<Map<string, A>> {
    return this.one().findByKeys(ids);
  }
  findAllByKeys(field: string, keys: readonly string[]): Promise<Map<string, A[]>> {
    return this.one().findAllByKeys(field, keys);
  }
  create(input: Insert<A> | Create<A>): Promise<A> {
    return this.one().create(input as never);
  }
  createAll(inputs: readonly Partial<A>[]): Promise<A[]> {
    return this.one().createAll(inputs);
  }
  upsert(input: Partial<A>): Promise<A> {
    return this.one().upsert(input);
  }
  upsertAll(inputs: readonly Partial<A>[]): Promise<number> {
    return this.one().upsertAll(inputs);
  }
  update(id: string | Primary<A>, input: Partial<A> | Update<A>): Promise<A> {
    return this.one().update(id as string, input as Partial<A>);
  }
  updateByKeys(ids: readonly string[], change: Change<A>): Promise<Map<string, A>> {
    return this.one().updateByKeys(ids, change);
  }
  delete(id: string | Primary<A>): Promise<boolean> {
    return this.one().delete(id as string);
  }
  output<View extends SchemaView>(schema: View): Storage<OutputOf<View, A>> {
    return this.one().output(schema) as never;
  }
  /**
   * The engine's own client, or a typed, read-only query over the entities named.
   * Ex: `this.client({ post: Post }).selectFrom('post').select('title')`.
   */
  client(): unknown;
  client<E extends QueriedEntities>(entities: E): ClientOf<E>;
  client(entities?: QueriedEntities): unknown {
    return this.storages[0].client(entities);
  }

  protected one(): Storage<A> {
    if (this.storages.length > 1) {
      throw new Error(
        `${this.constructor.name} owns ${this.storages.length} entities, so it forwards no gesture: ` +
          'write through this.storages.',
      );
    }

    return this.storages[0];
  }
}
Object.defineProperty(Repository.prototype, Symbol.for('fougere.repository'), {
  value: true,
});
