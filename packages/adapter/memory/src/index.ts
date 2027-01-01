/** Rows in memory — the source that ships no driver, gone with the process. */
import { Sources, storageOver, type Source } from '@fougere/core';
import { Format, type Accepted } from '@fougere/schema';
import { MapStore } from './MapStore.js';

/** The whole port over a Map, per entity. */
export const createMemoryStorage = storageOver(() => new MapStore());

/** A source keeping rows in one Map per entity name. */
export function createMemorySource(): Source {
  const stores = new Map<string, MapStore>();
  const storageFactory = storageOver((_entity, name) => {
    const store = stores.get(name) ?? new MapStore();
    stores.set(name, store);

    return store;
  });

  return { storageFactory, name: 'memory', enforces: ['unique'] };
}

const MEMORY = Format.object('source/memory')
  .key('type', Format.tokens(['memory']))
  .needs('type')
  .closed();

declare module '@fougere/core' {
  interface FougereSources {
    memory: Accepted<typeof MEMORY>;
  }
}

Sources.register('memory', { format: MEMORY, open: () => createMemorySource() });
