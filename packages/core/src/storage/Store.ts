import type { SchemaView } from '@fougere/schema';
import type { StorageFactory } from './StorageFactory.js';
import { StoreStorage } from './StoreStorage.js';
import type { Values } from './Values.js';

/** Instances addressed by key — what an adapter supplies, and all of it. */
export interface Store {
  get(key: string): Promise<Values | undefined>;
  has(key: string): Promise<boolean>;
  set(key: string, values: Values): Promise<void>;
  delete(key: string): Promise<boolean>;
  /** Everything it holds. A realization that cannot answer this cheaply says so in its doc. */
  all(): Promise<Values[]>;
  /** Handed on by `Storage.client()` — the Map, the directory, whatever it is. */
  readonly client: unknown;
}

/** The storages of a source that only keeps rows by key, one per entity over the store it opens. */
export function storageOver(
  open: (entity: SchemaView, name: string) => Store,
): StorageFactory {
  return (entity, name) => new StoreStorage(entity, name, open(entity, name));
}
