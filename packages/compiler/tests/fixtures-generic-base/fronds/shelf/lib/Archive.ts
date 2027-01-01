import type { ListOptions, Repository } from '@fougere/core';
import type { Create, Primary, Update } from '@fougere/schema';

export class Archive<X> {
  constructor(protected repository: Repository<X>) {}

  list(options?: ListOptions) {
    return this.repository.list(options);
  }
  find(id: Primary<X>) {
    return this.repository.findById(id);
  }
  store(input: Create<X>) {
    return this.repository.create(input);
  }
  amend(id: Primary<X>, input: Update<X>) {
    return this.repository.update(id, input);
  }
}
