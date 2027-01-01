import type { Create, Primary, Update } from '@fougere/schema';
import type { ListOptions } from '../storage/ListOptions.js';
import type { ListResult } from '../storage/ListResult.js';
import type { Repository } from './Repository.js';

/**
 * A handler that serves the rows of `X` as they are: `list`, `findById`, `create`, `update`, `delete`.
 * Ex: `export default class TaskHandler extends Crud<Task> {}`.
 *
 * Documented: [handlers](https://fougere.dev/docs/concepts/handler).
 */
export class Crud<X> {
  constructor(protected repository: Repository<X>) {}

  /** The rows, a page at a time. */
  list(options?: ListOptions): Promise<ListResult<X>> {
    return this.repository.list(options);
  }
  /** The row of this key, nothing when there is none. */
  findById(id: Primary<X>): Promise<X | undefined> {
    return this.repository.findById(id);
  }
  /** Adds a row. */
  create(input: Create<X>): Promise<X> {
    return this.repository.create(input);
  }
  /** Changes the fields given and leaves the others. */
  update(id: Primary<X>, input: Update<X>): Promise<X> {
    return this.repository.update(id, input);
  }
  /** Removes the row of this key, and says whether there was one. */
  delete(id: Primary<X>): Promise<boolean> {
    return this.repository.delete(id);
  }
}
