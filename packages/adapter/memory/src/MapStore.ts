import type { Store, Values } from '@fougere/core';

/** Rows in a Map, each handed over as its own: changing what was read changes nothing that is kept. */
export class MapStore implements Store {
  readonly client = new Map<string, Values>();

  async get(key: string): Promise<Values | undefined> {
    const values = this.client.get(key);

    return values && MapStore.copyOf(values);
  }

  async has(key: string): Promise<boolean> {
    return this.client.has(key);
  }

  async set(key: string, values: Values): Promise<void> {
    this.client.set(key, MapStore.copyOf(values));
  }

  async delete(key: string): Promise<boolean> {
    return this.client.delete(key);
  }

  async all(): Promise<Values[]> {
    return [...this.client.values()].map(MapStore.copyOf);
  }

  private static copyOf(this: void, values: Values): Values {
    const copy: Values = { ...values };
    for (const [name, value] of Object.entries(copy))
      if (typeof value === 'object' && value !== null)
        copy[name] = structuredClone(value);

    return copy;
  }
}
