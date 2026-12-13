import type { Create, Primary } from '@fougere/schema';
import type { Repository } from '@fougere/core';

/** A base of the project's own, which Fougere knows nothing of. */
export default class Shelf<X> {
  constructor(protected rows: Repository<X>) {}

  open(id: Primary<X>): Promise<X | undefined> { return this.rows.findById(id); }
  put(input: Create<X>): Promise<X> { return this.rows.create(input); }
}
