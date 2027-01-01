import type { Repository } from '@fougere/core';

/** The latest entries of an entity, whichever it is asked for. */
export default class Recent<T> {
  constructor(private repository: Repository<T>) {}

  async latest(limit: number): Promise<T[]> {
    return this.repository.list({ limit });
  }
}
