import type { SourceConfig } from '@fougere/core';
import type { ResolvedStorage } from './ResolvedStorage.js';
import { RoutedStorage } from './RoutedStorage.js';
import type { SourceEntities } from './SourceEntities.js';
import { SourceEntry } from './SourceEntry.js';

type Config = Record<string, SourceConfig> | undefined;

/** The data layer from `sources:`; with no entry holding rows, they are kept in memory. */
export function resolveStorage(
  sources: Config,
  /** Where a relative `path:` is counted from: the directory of the config that named it. */
  root?: string,
): ResolvedStorage {
  const opened: Record<string, SourceEntities> = {};
  try {
    for (const [name, entry] of Object.entries(sources ?? {}))
      opened[name] = new SourceEntry(name, entry, root).open();

    return storageFrom(opened);
  } catch (refusal) {
    for (const { source } of Object.values(opened))
      void source.close?.().catch(() => undefined);
    throw refusal;
  }
}

/** The same routing with no source opened, each one's rows standing in memory. */
export function storageUnopened(sources: Config): ResolvedStorage {
  return storageFrom(
    Object.fromEntries(
      Object.entries(sources ?? {}).map(([name, entry]) => [
        name,
        new SourceEntry(name, entry).unopened(),
      ]),
    ),
  );
}

/** The same routing `resolveStorage` performs, over sources the caller built. */
export function storageFrom(sources: Record<string, SourceEntities>): ResolvedStorage {
  return new RoutedStorage(sources).resolved;
}

/** The data layer as `createApp` takes it. */
export function layerOf(storage: ResolvedStorage) {
  return {
    storageFactory: storage.storageFactory,
    sourceOf: storage.sourceOf,
    factoryIn: storage.factoryIn,
    transacts: storage.transacts,
    enforces: storage.enforces,
    references: storage.references,
    transacted: storage.transacted,
    pending: storage.pending,
    values: storage.values,
  };
}
