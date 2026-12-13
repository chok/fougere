import { subjectKeyOf, subjectsOf } from '../wire/SubjectKey.js';
import { upperFirst, type Create, type Insert, type Primary, type SchemaView, type Update } from '@fougere/schema';
import type { ListOptions } from '../storage/ListOptions.js';
import type { ListResult } from '../storage/ListResult.js';
import type { SelectOption } from '../storage/SelectOption.js';
import type { Change } from '../storage/Change.js';
import type { OutputOf } from './OutputOf.js';
import type { ClientOf, QueriedEntities } from '../storage/FougereClient.js';
import { storageKeyOf, type Storage } from '../storage/Storage.js';
import type { AbstractCtor } from '../Ctor.js';
import { anchorOf, type Extended } from './Extended.js';

type Rows<A, B, C, D> = [Storage<A>, ...([B] extends [never] ? [] : [Storage<B>]), ...([C] extends [never] ? [] : [Storage<C>]), ...([D] extends [never] ? [] : [Storage<D>])];

/**
 * The rows of an entity; extended by a handler, it serves `list`, `findById`, `create`, `update`, `delete`.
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

  list(options?: ListOptions & SelectOption): Promise<ListResult<A>> { return this.one().list(options); }
  findById(id: string | Primary<A>, options?: SelectOption): Promise<A | undefined> { return this.one().findById(id as string, options); }
  findBy(criteria: Partial<A> | Record<string, unknown>, options?: SelectOption): Promise<A | undefined> { return this.one().findBy(criteria, options); }
  findAllBy(criteria: Partial<A> | Record<string, unknown>, options?: SelectOption): Promise<A[]> { return this.one().findAllBy(criteria, options); }
  findByKeys(ids: readonly string[], options?: SelectOption): Promise<Map<string, A>> { return this.one().findByKeys(ids, options); }
  findAllByKeys(field: string, keys: readonly string[], options?: SelectOption): Promise<Map<string, A[]>> { return this.one().findAllByKeys(field, keys, options); }
  create(input: Insert<A> | Create<A>, options?: SelectOption): Promise<A> { return this.one().create(input as never, options); }
  createAll(inputs: readonly Partial<A>[], options?: SelectOption): Promise<A[]> { return this.one().createAll(inputs, options); }
  upsert(input: Partial<A>, options?: SelectOption): Promise<A> { return this.one().upsert(input, options); }
  upsertAll(inputs: readonly Partial<A>[], options?: SelectOption): Promise<number> { return this.one().upsertAll(inputs, options); }
  update(id: string | Primary<A>, input: Partial<A> | Update<A>, options?: SelectOption): Promise<A> { return this.one().update(id as string, input as Partial<A>, options); }
  updateByKeys(ids: readonly string[], change: Change<A>, options?: SelectOption): Promise<Map<string, A>> { return this.one().updateByKeys(ids, change, options); }
  delete(id: string | Primary<A>): Promise<boolean> { return this.one().delete(id as string); }
  output<View extends SchemaView>(schema: View): Storage<OutputOf<View, A>> { return this.one().output(schema) as never; }
  /**
   * The engine's own client, or a typed, read-only query over the entities named.
   * Ex: `this.client({ post: Post }).selectFrom('post').select('title')`.
   */
  client(): unknown;
  client<E extends QueriedEntities>(entities: E): ClientOf<E>;
  client(entities?: QueriedEntities): unknown {
    return this.storages[0].client(entities);
  }

  private one(): Storage<A> {
    if (this.storages.length > 1) {
      throw new Error(`${this.constructor.name} owns ${this.storages.length} entities, so it forwards no gesture: `
        + 'write through this.storages.');
    }

    return this.storages[0];
  }
}

/** Whether a class extends `Repository` — read off its prototype by a name two copies of core share. */
export function isRepository(ctor: unknown): boolean {
  return typeof ctor === 'function' && (ctor.prototype as Record<symbol, unknown> | undefined)?.[REPOSITORY] === true;
}

const REPOSITORY = Symbol.for('fougere.repository');
Object.defineProperty(Repository.prototype, REPOSITORY, { value: true });

/**
 * The entities a class extending `Repository` keeps the rows of, in order.
 * Ex: `Bank extends Repository<Account, Ledger>` → `['Account', 'Ledger']`.
 */
export function entitiesKeptBy(entry: { ctor: unknown; deps: readonly string[]; extends?: Extended }): string[] {
  if (!isRepository(entry.ctor)) return [];

  return entry.extends?.slice(1).map((entity) => anchorOf(entity).name) ?? storagesAskedBy(entry.deps);
}

/** What a class asks for, the rows of a view being those of its entity: `Repository<PostCard>` asks for `Repository<Post>`. */
export function anchoredDeps(deps: readonly string[], named: readonly AbstractCtor[]): string[] {
  const views = named.filter((one) => anchorOf(one) !== one);
  const anchored = new Map(views.flatMap((view) => [repositoryKeyOf, storageKeyOf].map((keyOf) => [keyOf(view.name), keyOf(anchorOf(view).name)] as const)));

  return deps.map((dep) => anchored.get(dep) ?? dep);
}

/** The entity whose rows a key names, `Repository<Post>`; nothing for an aggregate or any other key. */
export function entityOfRepositoryKey(key: string): string | undefined {
  const [entity, ...more] = subjectsOf(key, 'Repository') ?? [];

  return more.length === 0 ? entity : undefined;
}

/** The entities whose `Storage<…>` a constructor asks for, in order. */
export function storagesAskedBy(deps: readonly string[]): string[] {
  return deps.flatMap((dep) => subjectsOf(dep, 'Storage') ?? []);
}

/** Container key of an entity's repository — 'reading' → 'ReadingRepository'. */
export function repositoryKeyOf(entity: string): string {
  return subjectKeyOf('Repository', upperFirst(entity));
}
