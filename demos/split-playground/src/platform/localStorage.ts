import { storageOver, type Store, type Values } from '@fougere/core';

function localStore(name: string): Store {
  const prefix = `fougere:${name}:`;
  const read = (key: string): Values | undefined => {
    const raw = localStorage.getItem(prefix + key);

    return raw === null ? undefined : JSON.parse(raw);
  };

  return {
    client: localStorage,
    get: async (key) => read(key),
    has: async (key) => localStorage.getItem(prefix + key) !== null,
    set: async (key, values) => {
      localStorage.setItem(prefix + key, JSON.stringify(values));
    },
    delete: async (key) => {
      const had = localStorage.getItem(prefix + key) !== null;
      localStorage.removeItem(prefix + key);

      return had;
    },
    all: async () =>
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => read(key.slice(prefix.length))!),
  };
}

/** Rows kept in the browser's `localStorage`, one entry per row. */
export const localStorageSource = storageOver((_entity, name) => localStore(name));
