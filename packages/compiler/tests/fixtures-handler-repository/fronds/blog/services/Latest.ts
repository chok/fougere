import type { Repository } from '@fougere/core';

export default class Latest<T> {
  constructor(private repository: Repository<T>) {}

  async first(): Promise<T | undefined> {
    return (await this.repository.list({ limit: 1 }))[0];
  }
}
