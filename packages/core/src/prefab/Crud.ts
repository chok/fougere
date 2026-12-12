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
  constructor(protected rows: Repository<X>) {}

  list(options?: ListOptions): Promise<ListResult<X>> { return this.rows.list(options); }
  findById(id: Primary<X>): Promise<X | undefined> { return this.rows.findById(id); }
  create(input: Create<X>): Promise<X> { return this.rows.create(input); }
  update(id: Primary<X>, input: Update<X>): Promise<X> { return this.rows.update(id, input); }
  delete(id: Primary<X>): Promise<boolean> { return this.rows.delete(id); }
}
