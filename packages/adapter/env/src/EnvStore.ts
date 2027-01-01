import type { Store, Values } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import type { Env } from './Env.js';

/** The rows of an entity as the environment holds them, which no call changes. */
export class EnvStore implements Store {
  private readonly rows: () => Map<string, Values>;

  constructor(
    readonly client: Env,
    entity: SchemaView,
    private readonly name: string,
  ) {
    this.rows = client.rows(entity, name);
  }

  async get(key: string): Promise<Values | undefined> {
    return this.rows().get(key);
  }

  async has(key: string): Promise<boolean> {
    return this.rows().has(key);
  }

  async set(key: string): Promise<never> {
    return this.refuse(key);
  }

  async delete(key: string): Promise<never> {
    return this.refuse(key);
  }

  async all(): Promise<Values[]> {
    return [...this.rows().values()];
  }

  private refuse(key: string): never {
    throw new Error(
      `source 'env' is read-only: ${this.name} '${key}' is changed in the environment (${this.client.variable(this.name, '*', key)}).`,
    );
  }
}
