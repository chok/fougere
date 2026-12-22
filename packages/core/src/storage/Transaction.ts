import type { Storage } from './Storage.js';

/** `Transaction<[Account, Ledger]>` — writes that stand or fall as one. */
export interface Transaction<E extends readonly unknown[]> {
  run<R>(fn: (entities: { [K in keyof E]: Storage<E[K]> }) => Promise<R>): Promise<R>;
}
