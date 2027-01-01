/**
 * What a page may ask a facade for, read by the compiler rather than at the first call.
 *
 * The claims here come from the HANDLER's own type, not from the generated `.d.ts`: a page
 * names its facade once, and which operations exist — and what each answers — follows from the
 * class that serves them. That is what removes the row shapes pages write by hand: 13 of them
 * across this repo today, five incompatible versions of one Post among them.
 */
import { describe, it, expect } from 'vitest';
import { facade } from '@fougere/app/client';
import { useQuery, useCommand } from '../src/useFougereData.js';

interface PostHandler {
  list(): Promise<{ id: string; title: string }[]>;
  findById(id?: string): Promise<{ id: string; slug: string } | undefined>;
  publish(): Promise<{ id: string; slug: string }>;
  delete(): Promise<boolean>;
  update(
    id: string,
    change: { title?: string; publishAt?: Date },
  ): Promise<{ id: string }>;
}

interface AuthorHandler {
  list(): Promise<{ id: string; name: string }[]>;
}

declare module '@fougere/core/contract' {
  interface FougereOperations {
    'post.list': { errors: never; params: {}; list: true };
    'post.findById': { errors: 'NOT_FOUND'; params: { id: 0 } };
    'post.update': { errors: never; params: { id: 0 }; input: 1; writes: true };
    'post.publish': { errors: 'CONFLICT' | 'FORBIDDEN' };
    'author.list': { errors: never };
  }
  interface FougereHandlers {
    post: PostHandler;
    author: AuthorHandler;
  }
}

const posts = facade('post');

/**
 * Never called — a hook outside a render has nothing to hold. What it holds is the compiler's
 * answer, which is the whole subject: `typecheck` reads this file, vitest erases it.
 */
export function pinned(): void {
  const one = useQuery(posts, 'findById');
  const rows = useQuery(posts, 'list');
  const publish = useCommand(posts, 'publish');
  const remove = useCommand(posts, 'delete');

  const slug: string | undefined = one.data?.slug;
  const first: { id: string; title: string } | undefined = rows.items[0];
  const published: Promise<{ id: string; slug: string } | null> = publish.execute();
  const gone: Promise<boolean | null> = remove.execute();

  void [slug, first, published, gone];

  // The refusals come from the generated keys, not from the class: TypeScript records
  // nothing about what a function throws, so only the scan's walk can say.
  const refused: 'CONFLICT' | 'FORBIDDEN' | undefined = publish.error?.code;
  void [refused, publish.error && reasonFor(publish.error.code)];

  // @ts-expect-error — `publsh` is not an operation of PostHandler.
  useQuery(posts, 'publsh');

  useQuery(posts, 'list', {
    query: { limit: 5, orderBy: 'title', where: { title: { contains: 'oak' } } },
  });
  // @ts-expect-error — a post has no `titel` to filter by.
  useQuery(posts, 'list', { query: { where: { titel: 'oak' } } });
  // @ts-expect-error — nor to order by.
  useQuery(posts, 'list', { query: { orderBy: 'titel' } });
  // @ts-expect-error — the parameter is `id`.
  useQuery(posts, 'findById', { params: { ide: 'a' } });
  // @ts-expect-error — a page that reads by updating would write each time it is shown.
  useQuery(posts, 'update', { params: { id: 'a' }, input: {} });
  void useCommand(posts, 'update').execute({
    params: { id: 'a' },
    input: { publishAt: '2027-01-03T11:00:00Z' },
  });
  void useCommand(posts, 'update').execute({
    params: { id: 'a' },
    // @ts-expect-error — a change names the fields of the row.
    input: { titel: 'b' },
  });

  // @ts-expect-error — no facade of this app answers at 'ledger'.
  facade('ledger');

  // @ts-expect-error — an entity class is not a facade: a page names the handler that answers.
  useQuery(class Post {}, 'list');
}

/**
 * What a page does with a narrowed refusal: one case each, and a `never` default.
 *
 * This is the claim the whole chain exists for. The day `publish` learns to throw a fifth
 * code, the generated module widens the union, `assertNever` receives a string where it
 * expects `never`, and the build stops on the page that has no case for it. A page wanting
 * the old behaviour writes `default: show(error.message)` and nothing ever breaks — the
 * exhaustiveness is the page's choice, not the framework's rule.
 */
function reasonFor(code: 'CONFLICT' | 'FORBIDDEN'): string {
  switch (code) {
    case 'CONFLICT':
      return 'Already published.';
    case 'FORBIDDEN':
      return 'Only the author can publish it.';
    default:
      return assertNever(code);
  }
}

function assertNever(code: never): never {
  throw new Error(`Unhandled refusal: ${String(code)}`);
}

describe('the facade a page names', () => {
  it('is a claim the compiler holds, not one a run can make', () => {
    expect(typeof pinned).toBe('function');
  });
});
