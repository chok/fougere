# Working in this application

This project is built with **Fougere**, a TypeScript framework you may not know. This file is enough
to write and change it; `CLAUDE.md` holds the model behind it. Everything here is checked: `fougere
check` and the boot refuse what does not hold, naming the file and the line to write — read the
refusal, it tells you what to do.

## Where things go

```
fronds/<frond>/entities/   one class per entity: what a row IS, and its rules
fronds/<frond>/handlers/   one class per address: its public methods are the operations
tests/                     tests that see the app from outside: they import entities and
                           call operations with app.call, never a handler or a service
fougere.config.ts          processes: — which process runs which frond, and where it answers
```

## An entity: its fields, and their rules

```ts
import { date, entity, list, number, oneOf, optional, primary, readOnly, text } from '@fougere/schema';

export default class Post extends entity({
  id: primary(),
  title: text({ min: 1, max: 80 }),
  authorId: text({ format: 'uuid' }),
  tags: list(text({ max: 20, pattern: '^[a-z0-9-]+$' }), { max: 8 }),
  rating: optional(number({ min: 1, max: 5, integer: true })),
  status: readOnly(oneOf('draft', 'published', { default: 'draft' })),
  publishedAt: readOnly(optional(date())),
}) {}
```

- `text({ min, max, pattern, format })`, `number({ min, max, integer })`, `list(field, { max })`,
  `oneOf(...)`, `date()`, `email()`.
- `optional(field)`: may be absent. `readOnly(field)`: no caller writes it, the handler does.
  `unique(field)`: no two rows share the value — a duplicate is refused `CONFLICT`.
- A rule lives on the field, once. Validation, the refusal (`VALIDATION_FAILED`, unknown keys
  included) and every protocol follow from it: never check a field's rule again in a handler.

## A handler: the operations of one address

```ts
import { ErrorCode, FougereError, type Facade, type Repository } from '@fougere/core';
import type { Primary } from '@fougere/schema';
import type AuthorHandler from '@fronds/people/handlers/AuthorHandler.js';
import Post from '../entities/Post.js';

export class CreatePost extends Post.pick('title', 'authorId', 'tags') {}

export default class PostHandler {
  constructor(private posts: Repository<Post>, private authors: Facade<AuthorHandler>) {}

  async create(input: CreatePost): Promise<Post> {
    await this.authors.find(input.authorId);

    return this.posts.create(input);
  }

  async find(id: Primary<Post>): Promise<Post> {
    const post = await this.posts.findById(id);
    if (!post) throw new FougereError({ code: ErrorCode.NOT_FOUND, message: `Post '${id}' not found` });

    return post;
  }

  async list(status?: Post['status']): Promise<Post[]> {
    return status === undefined ? this.posts.list() : this.posts.findAllBy({ status });
  }
}
```

- `PostHandler` answers at the address `post`: `post.create`, `post.find`, `post.list`.
- `Repository<Post>` gives `create`, `findById`, `findBy`, `findAllBy`, `list`, `update`, `delete`:
  filter with them, never by reading every row.
- What a caller sends is a view of the entity (`Post.pick(...)`); `id: Primary<Post>` designates a post
  by its primary field, whatever its name; an optional parameter is read from the query.
- To serve the five operations of the rows as they are, extend `Crud<Post>` instead of writing them.
- Another frond is reached through its facade (`Facade<AuthorHandler>`), never through its rows. The
  code is the same whether that frond runs here or in another process: `processes:` decides, and a
  call to a process that does not answer is refused `SERVICE_UNAVAILABLE` by itself.

## Tests

```ts
import { down, testApp } from '@fougere/testing';

await using app = await testApp();

await app.call('post.create', { input: { title: 'Hello', authorId, tags: [] } });
await app.call('post.find', { params: { id } });

await using split = await testApp({ split: true, faults: { 'author.find': down() } });
```

- `app.call('address.op', { input, params })` calls through the facade a caller meets; a refusal
  rejects with its `code` (`await expect(app.call(…)).rejects.toMatchObject({ code: 'NOT_FOUND' })`).

- `testApp()` boots the app in memory; a file under `fronds/<frond>/tests/` boots that frond alone.
- `testApp({ split: true })` starts every process of `processes:` apart, as deployed.
- `faults: { 'address.op': down() }` breaks a call on its way to another process — also
  `slow(ms)`, `flaky(n)`, `refused(code)`.

## Checking your work

After every change to handlers, entities, fronds, configuration or topology:

1. Run `fougere check`, and fix every error it reports before going on.
2. Run `__run__ test` while you work: the app in one process.
3. Run `__run__ typecheck`.
4. Before saying the work is done, run `__run__ test:all`: one process, then split as `processes:`
   says, then the calls to another process no test broke.

```bash
fougere check
__run__ test
__run__ typecheck
__run__ test:all
```
