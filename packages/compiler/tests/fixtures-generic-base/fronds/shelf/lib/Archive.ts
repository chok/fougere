import type { ListOptions, Repository } from '@fougere/core';
import type { Create, Primary, Update } from '@fougere/schema';

export class Archive<X> {
  constructor(protected rows: Repository<X>) {}

  list(options?: ListOptions) { return this.rows.list(options); }
  find(id: Primary<X>) { return this.rows.findById(id); }
  store(input: Create<X>) { return this.rows.create(input); }
  amend(id: Primary<X>, input: Update<X>) { return this.rows.update(id, input); }
}
