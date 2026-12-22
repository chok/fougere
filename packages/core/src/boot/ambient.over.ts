/** The realization over an async context, whichever runtime hands it over. */
import type { Ambient, Slot } from './ambient-port.js';

/** What `AsyncLocalStorage` is to this realization — the class, never its module. */
export interface AsyncContext {
  new <T>(): { getStore(): T | undefined; run<R>(store: T, fn: () => R): R };
}

export function ambientOver(AsyncLocalStorage: AsyncContext): Ambient {
  const slots = new Map<string, Slot<unknown>>();

  return {
    degraded: false,

    slot<T>(name: string): Slot<T> {
      const existing = slots.get(name);
      if (existing) return existing as Slot<T>;

      const storage = new AsyncLocalStorage<T>();
      const slot: Slot<T> = { current: () => storage.getStore(), within: (value, fn) => storage.run(value, fn) };
      slots.set(name, slot as Slot<unknown>);

      return slot;
    },
  };
}
