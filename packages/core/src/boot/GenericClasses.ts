import type { Frond } from '../descriptor/Frond.js';
import { nameOf, type FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { Dependency } from '../wire/Dependency.js';
import { Key } from '../wire/Key.js';

/**
 * The generic classes a frond can ask for, its parent's included: one is built per type asked for.
 * Ex: `Cache<T>` asked as `Cache<Post>` and `Cache<User>` is two providers.
 */
export class GenericClasses {
  private readonly byName: ReadonlyMap<string, ProviderEntry>;

  constructor(private readonly frond: Frond) {
    const providers = [...(frond.parent?.providers ?? []), ...frond.providers];
    this.byName = new Map(
      providers
        .filter((provider) => provider.generics)
        .map((provider) => [nameOf(provider), provider] as const),
    );
  }

  /** The frond with the providers its classes ask for in place of the generics they are built from. */
  specialized(): FrondDescriptor {
    if (this.byName.size === 0) return this.frond;

    const { handlers, presenters, collectors, providers } = this.frond;
    const written = providers.filter((provider) => !provider.generics);
    const asked = new Map(
      [...handlers, ...presenters, ...collectors, ...written]
        .flatMap(({ asks }) => asks)
        .map((dependency) => [Key.fromDependency(dependency), dependency] as const),
    );
    const built = this.buildProviders(asked);
    const bare = providers.filter(
      (provider) => provider.generics && asked.has(nameOf(provider)),
    );

    return { ...this.frond, providers: [...written, ...bare, ...built] };
  }

  /** A generic may ask for another one, so `asked` grows while it is read. */
  private buildProviders(asked: Map<string, Dependency>): ProviderEntry[] {
    const providers: ProviderEntry[] = [];
    for (const [key, dependency] of asked) {
      const generic =
        typeof dependency === 'string' ? undefined : this.byName.get(dependency[0]);
      if (!generic || typeof dependency === 'string') continue;

      const provider = this.build(generic, key, dependency);
      providers.push(provider);
      for (const one of provider.asks)
        if (!asked.has(Key.fromDependency(one))) asked.set(Key.fromDependency(one), one);
    }

    return providers;
  }

  private build(
    { generics = [], ...provider }: ProviderEntry,
    name: string,
    [, ...types]: Exclude<Dependency, string>,
  ): ProviderEntry {
    const args = new Map(
      generics.flatMap((generic, at) =>
        types[at] === undefined ? [] : [[generic, types[at]] as const],
      ),
    );
    const asks = provider.asks.map((dependency) => Key.bind(dependency, args));

    return {
      ...provider,
      name,
      asks,
      deps: asks.map((dependency) => Key.fromDependency(dependency)),
      ...(provider.implements
        ? {
            implements: provider.implements.map((port) =>
              Key.fromDependency(Key.bind(port, args)),
            ),
          }
        : {}),
    };
  }
}
