import type { Repository } from '@fougere/core';

/** Keeps what was read once. Written once, for any entity: it names none. */
export default class Cache<T> {
  private readonly kept = new Map<string, T>();
  served = 0;

  constructor(private repository: Repository<T>) {}

  async get(id: string): Promise<T | undefined> {
    const known = this.kept.get(id);
    if (known) {
      this.served++;

      return known;
    }
    const found = await this.repository.findById(id);
    if (found) this.kept.set(id, found);

    return found;
  }
}
