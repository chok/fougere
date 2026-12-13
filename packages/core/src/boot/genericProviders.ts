import { nameOf, type FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import { subjectsOf } from '../wire/SubjectKey.js';

/**
 * A frond with one provider per type a generic class is asked for.
 * Ex: `Cache<T>` asked as `Cache<Post>` and `Cache<User>` is two providers.
 */
export function withGenericProviders(frond: FrondDescriptor, parent?: FrondDescriptor): FrondDescriptor {
  const generics = [...frond.providers, ...(parent?.providers ?? [])].filter((one) => one.generics);
  if (generics.length === 0) return frond;

  const written = frond.providers.filter((one) => !one.generics);
  const asked = new Set([...frond.handlers, ...frond.presenters, ...frond.collectors, ...written].flatMap(({ deps }) => deps));
  const built = new Map<string, ProviderEntry>();
  for (const key of asked) {
    const provider = generics.map((one) => builtFor(one, key)).find((one) => one !== undefined);
    if (!provider) continue;

    built.set(key, provider);
    for (const dep of provider.deps) asked.add(dep);
  }
  const bare = frond.providers.filter((one) => one.generics && asked.has(nameOf(one)));

  return { ...frond, providers: [...written, ...bare, ...built.values()] };
}

function builtFor({ generics = [], ...provider }: ProviderEntry, key: string): ProviderEntry | undefined {
  const types = subjectsOf(key, nameOf(provider));
  if (!types) return undefined;

  const typeOf = new Map(generics.map((generic, at) => [generic, types[at] ?? generic]));
  const written = (type: string): string => type.replace(/[\w$]+/g, (name) => typeOf.get(name) ?? name);

  return {
    ...provider,
    name: key,
    deps: provider.deps.map(written),
    ...(provider.implements ? { implements: provider.implements.map(written) } : {}),
  };
}
