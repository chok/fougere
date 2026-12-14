import { nameOf, type FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import { boundTo, keyOf, type Dependency } from '../wire/Dependency.js';

/**
 * A frond with one provider per type a generic class is asked for.
 * Ex: `Cache<T>` asked as `Cache<Post>` and `Cache<User>` is two providers.
 */
export function withGenericProviders(frond: FrondDescriptor, parent?: FrondDescriptor): FrondDescriptor {
  const generics = new Map([...(parent?.providers ?? []), ...frond.providers].filter((one) => one.generics).map((one) => [nameOf(one), one]));
  if (generics.size === 0) return frond;

  const written = frond.providers.filter((one) => !one.generics);
  const asked = new Map([...frond.handlers, ...frond.presenters, ...frond.collectors, ...written].flatMap(({ asks }) => asks).map((one) => [keyOf(one), one]));
  const built: ProviderEntry[] = [];
  for (const [key, dependency] of asked) {
    const generic = typeof dependency === 'string' ? undefined : generics.get(dependency[0]);
    if (!generic) continue;

    const provider = builtFor(generic, key, dependency);
    built.push(provider);
    for (const one of provider.asks) asked.set(keyOf(one), asked.get(keyOf(one)) ?? one);
  }
  const bare = frond.providers.filter((one) => one.generics && asked.has(nameOf(one)));

  return { ...frond, providers: [...written, ...bare, ...built] };
}

function builtFor({ generics = [], ...provider }: ProviderEntry, name: string, [, ...types]: Exclude<Dependency, string> | string): ProviderEntry {
  const args = new Map(generics.flatMap((generic, at) => (types[at] === undefined ? [] : [[generic, types[at]] as const])));
  const asks = provider.asks.map((one) => boundTo(one, args) as Dependency);

  return {
    ...provider,
    name,
    asks,
    deps: asks.map(keyOf),
    ...(provider.implements ? { implements: provider.implements.map((one) => keyOf(boundTo(one, args))) } : {}),
  };
}
