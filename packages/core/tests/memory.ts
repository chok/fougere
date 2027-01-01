import {
  storageOver,
  type StorageFactory,
  type Store,
  type Values,
} from '../src/index.js';

export function mapStore(): Store {
  const map = new Map<string, Values>();

  return {
    client: map,
    get: async (key) => map.get(key),
    has: async (key) => map.has(key),
    set: async (key, values) => {
      map.set(key, values);
    },
    delete: async (key) => map.delete(key),
    all: async () => [...map.values()],
  };
}

/** Rows in a Map, one per entity — for a test about something other than where rows live. */
export const memory: StorageFactory = storageOver(mapStore);

/** The same, where an entity asked for twice is the same rows — what every source does, and what a `Transaction` needs. */
export function sharedMemory(): StorageFactory {
  const stores = new Map<string, Store>();

  return storageOver((_entity, name) => {
    const store = stores.get(name) ?? mapStore();
    stores.set(name, store);

    return store;
  });
}
