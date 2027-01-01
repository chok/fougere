/**
 * The primitives, in Svelte — testable without a DOM, which is exactly why the
 * package is written with stores rather than runes.
 *
 * What is pinned here is the CONTRACT the three clients share: a read designates by
 * class and verb, a command on an entity revalidates the reads mounted on that same
 * entity, a form's fields come from the entity's own axes, and a refusal lands per
 * field whoever validated. The Vue and React versions state the same things against
 * their own state primitives; if one of them drifts, this is the shape it drifted from.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { entity, primary, text, oneOf, readOnly, created, ref } from '@fougere/schema';
import { facade } from '@fougere/app/client';
import { useCommand } from '../src/useFougereData/CommandStore.js';
import { useQuery } from '../src/useFougereData/QueryStore.js';
import { useFormFor } from '../src/useFormFor.js';
import { hydrateSession, refreshSession } from '../src/useCurrentUser.js';

class Post extends entity({
  id: primary(),
  title: text({ min: 1, max: 200 }),
  body: text(),
  createdAt: created(),
  status: readOnly(oneOf('draft', 'published', { default: 'draft' })),
}) {}

/** The facades, named — what a page holds instead of an entity class. */
const posts = facade('post');
const authors = facade('author');

/** The wire, stubbed: one JSON-RPC answer per call, and the calls recorded. */
function wire(answer: (method: string, params: unknown) => unknown) {
  const calls: { method: string; params: any }[] = [];
  globalThis.fetch = vi.fn(async (_url: any, init: any) => {
    const body = JSON.parse(init.body);
    calls.push({ method: body.method, params: body.params });
    const result = answer(body.method, body.params);

    return {
      json: async () =>
        result instanceof Error
          ? {
              jsonrpc: '2.0',
              id: body.id,
              error: {
                code: -32000,
                message: result.message,
                data: (result as any).data,
              },
            }
          : { jsonrpc: '2.0', id: body.id, result },
    } as any;
  }) as any;

  return calls;
}

/** Let the store's own fetch settle. */
const settle = () => new Promise((r) => setTimeout(r, 0));

/**
 * The link's registry is module-global by design — a command has to find reads it
 * never met. So a test leaving a query mounted pollutes the next one, and that is
 * not hypothetical: it happened here, and the symptom looked like a double fetch in
 * the framework. Disposal belongs in teardown, not after an assertion that can fail.
 */
const mounted: { dispose(): void }[] = [];
const track = <T extends { dispose(): void }>(store: T): T => (
  mounted.push(store),
  store
);

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  for (const store of mounted.splice(0)) store.dispose();
});

describe('useQuery', () => {
  it('designates by class and verb, and reads on mount', async () => {
    const calls = wire(() => [{ id: 'a', title: 'first' }]);
    const rows = track(useQuery(posts, 'list'));

    expect(get(rows).loading).toBe(true);
    await settle();

    expect(calls[0]!.method).toBe('post.list');
    expect(get(rows).items).toEqual([{ id: 'a', title: 'first' }]);
    expect(get(rows).loading).toBe(false);
  });

  it('drops an answer that arrives after a later question', async () => {
    let asked = 0;
    globalThis.fetch = vi.fn(async (_url: any, init: any) => {
      const { id } = JSON.parse(init.body);
      const nth = ++asked;
      await new Promise((resolve) => setTimeout(resolve, nth === 1 ? 30 : 1));

      return {
        json: async () => ({
          jsonrpc: '2.0',
          id,
          result: [{ id: nth === 1 ? 'slow' : 'quick' }],
        }),
      } as any;
    }) as any;
    const query = track(useQuery(posts, 'list'));
    void query.refresh();
    await new Promise((resolve) => setTimeout(resolve, 60));

    expect(get(query).items).toEqual([{ id: 'quick' }]);
  });

  it('reads the page facts out of an envelope', async () => {
    wire(() => ({ items: [{ id: 'a' }], total: 7, hasMore: true }));
    const rows = track(useQuery(posts, 'list'));
    await settle();

    expect(get(rows).items).toEqual([{ id: 'a' }]);
    expect(get(rows).total).toBe(7);
    expect(get(rows).hasMore).toBe(true);
  });

  it('does not read when told not to', async () => {
    const calls = wire(() => []);
    const rows = track(useQuery(posts, 'list', undefined, { immediate: false }));
    await settle();

    expect(calls).toHaveLength(0);
    expect(get(rows).loading).toBe(false);
  });

  it('carries a refusal instead of throwing at the subscriber', async () => {
    wire(() => Object.assign(new Error('nope'), {}));
    const rows = track(useQuery(posts, 'list'));
    await settle();

    expect(get(rows).error?.message).toContain('nope');
    expect(get(rows).items).toEqual([]);
  });
});

describe('the link — a command revalidates the reads on its entity', () => {
  it('re-reads a mounted query after a successful command', async () => {
    let round = 0;
    const calls = wire((method) =>
      method === 'post.list' ? [{ id: String(++round) }] : { ok: true },
    );

    const rows = track(useQuery(posts, 'list'));
    await settle();
    expect(get(rows).items).toEqual([{ id: '1' }]);

    await useCommand(posts, 'publish').execute({ params: { id: '1' } });
    await settle();

    expect(get(rows).items).toEqual([{ id: '2' }]);
    expect(calls.map((c) => c.method)).toEqual([
      'post.list',
      'post.publish',
      'post.list',
    ]);
  });

  it('forgets a read once disposed — a stale key would refetch nothing', async () => {
    const calls = wire(() => []);
    const rows = track(useQuery(posts, 'list'));
    await settle();
    rows.dispose();

    await useCommand(posts, 'publish').execute();
    await settle();

    expect(calls.filter((c) => c.method === 'post.list')).toHaveLength(1);
  });

  it("leaves another entity's reads alone", async () => {
    const calls = wire(() => []);

    track(useQuery(authors, 'list'));
    await settle();
    await useCommand(posts, 'publish').execute();
    await settle();

    expect(calls.filter((c) => c.method === 'author.list')).toHaveLength(1);
  });
});

describe('useCommand', () => {
  it('reports a refusal on the store and answers null, throwing nothing', async () => {
    wire(() => new Error('Only the author can publish'));
    const publish = useCommand(posts, 'publish');

    expect(await publish.execute()).toBeNull();
    expect(get(publish).error?.message).toContain('Only the author can publish');
    expect(get(publish).loading).toBe(false);
  });
});

describe('useFormFor', () => {
  it('offers only the fields a client may supply', () => {
    const form = useFormFor(Post);
    const names = form.fields.map((f) => f.name);

    // `id` and `createdAt` are filled by the lifecycle axis, `status` is readOnly.
    expect(names).toEqual(['title', 'body']);
  });

  it("carries the shape's bounds under the names a browser enforces", () => {
    const form = useFormFor(Post);
    expect(form.fieldsByName.title!.attrs).toMatchObject({
      minLength: 1,
      maxLength: 200,
      required: true,
    });
  });

  it('validates locally with the same rules the handler runs', async () => {
    const calls = wire(() => ({ id: 'new' }));
    const form = useFormFor(Post);

    form.values.set({ title: '', body: 'b' });
    expect(await form.submit()).toBeNull();
    // 'Required', not 'too short': an empty control is an ABSENT value at the create
    // boundary (`payloadOf` drops it), so the lifecycle axis validates it, not the shape.
    expect(get(form.errors).title).toBe('Required');
    // Refused before the wire — the round-trip is saved, not just reported.
    expect(calls).toHaveLength(0);
  });

  it('sends what the form holds once it passes', async () => {
    const calls = wire(() => ({ id: 'new' }));
    const form = useFormFor(Post);

    form.values.set({ title: 'ok', body: 'b' });
    expect(await form.submit()).toEqual({ id: 'new' });
    expect(calls[0]!.method).toBe('post.create');
    expect(calls[0]!.params.input).toEqual({ title: 'ok', body: 'b' });
  });

  it('opens again on a fresh row once one is created, and keeps what a refusal sent back', async () => {
    wire(() => ({ id: 'new' }));
    const form = useFormFor(Post);

    form.values.set({ title: 'ok', body: 'b' });
    await form.submit();
    expect(get(form.values)).toEqual({ title: undefined, body: undefined });

    form.values.set({ title: '', body: 'b' });
    await form.submit();
    expect(get(form.values)).toEqual({ title: '', body: 'b' });
  });

  it('lands a remote refusal per field, so the form never knows who validated', async () => {
    wire(() =>
      Object.assign(new Error('title: too short'), {
        data: {
          code: 'VALIDATION_FAILED',
          details: { errors: [{ path: ['title'], message: 'too short' }] },
        },
      }),
    );
    const form = useFormFor(Post);

    // Passes the local validator, so only the server can refuse it.
    form.values.set({ title: 'fine', body: 'b' });
    expect(await form.submit()).toBeNull();
    expect(get(form.errors).title).toBe('too short');
  });

  it('rides the op it is told to, on the target it names', async () => {
    const calls = wire(() => ({ id: 'a' }));
    const form = useFormFor(Post, {
      op: 'update',
      params: { id: 'a' },
      initial: { title: 'was', body: 'b' },
    });

    expect(get(form.values).title).toBe('was');
    await form.submit();
    expect(calls[0]!.method).toBe('post.update');
    expect(calls[0]!.params.params).toEqual({ id: 'a' });
    expect(get(form.values).title).toBe('was');
  });
});

describe('the packaging decision', () => {
  it('uses no runes, so the package compiles with tsc alone', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');

    // A `.svelte.ts` file needs the Svelte compiler, so a library written with runes
    // ships SOURCE and forces every consumer's bundler to compile it. Stores are
    // plain TypeScript — which is why the tests above run with no compiler and no
    // DOM at all. That is the decision, and this is what would catch its reversal.
    const sources = readdirSync('src').filter((f) => f.endsWith('.ts'));
    expect(sources.length).toBeGreaterThan(0);

    for (const file of sources) {
      expect(file).not.toMatch(/\.svelte\.ts$/);
      const code = readFileSync(join('src', file), 'utf8');
      expect(code).not.toMatch(/\$state\(|\$derived\(|\$effect\(/);
    }
  });
});

describe('useFormFor — a reference', () => {
  class Writer extends entity({ id: primary(), name: text() }) {}
  class Note extends entity({ id: primary(), body: text(), writerId: ref(Writer) }) {}
  const rows = [
    { id: 'w1', name: 'Alice' },
    { id: 'w2', name: 'Bob' },
  ];

  it('searches its target by the field that names a row, a handful at a time', async () => {
    const calls = wire((method, params: any) =>
      method === 'writer.list'
        ? rows.filter(
            (row) =>
              !params.query.where || row.name.includes(params.query.where.name.contains),
          )
        : null,
    );
    const form = useFormFor(Note);

    await form.search('writerId', 'Bo');
    expect(get(form.choices).writerId).toEqual([{ value: 'w2', label: 'Bob' }]);
    expect(calls.at(-1)!.params.query).toEqual({
      limit: 21,
      where: { name: { contains: 'Bo' } },
    });
  });

  it('offers what the last search found, whichever answers last', async () => {
    globalThis.fetch = vi.fn(async (_url: any, init: any) => {
      const body = JSON.parse(init.body);
      const text = JSON.stringify(body.params ?? {}).includes('slow') ? 'slow' : 'quick';
      await new Promise((resolve) => setTimeout(resolve, text === 'slow' ? 40 : 1));

      return {
        json: async () => ({
          jsonrpc: '2.0',
          id: body.id,
          result: [{ id: text, name: text }],
        }),
      } as any;
    }) as any;
    const form = useFormFor(Note);
    await Promise.all([
      form.search('writerId', 'slow'),
      form.search('writerId', 'quick'),
    ]);

    expect(get(form.choices).writerId).toEqual([{ value: 'quick', label: 'quick' }]);
  });
});

describe('a form that is sent', () => {
  it('sends once for a double click', async () => {
    const calls = wire(() => ({ id: 'new' }));
    const form = useFormFor(Post);
    form.values.set({ title: 'ok', body: 'b' });
    await Promise.all([form.submit(), form.submit()]);

    expect(calls.filter(({ method }) => method === 'post.create')).toHaveLength(1);
  });

  it('says a refused field under it, and not a second time beside the form', async () => {
    wire(() =>
      Object.assign(new Error('title: taken'), {
        data: {
          code: 'VALIDATION_FAILED',
          details: { errors: [{ path: ['title'], message: 'taken' }] },
        },
      }),
    );
    const form = useFormFor(Post);
    form.values.set({ title: 'ok', body: 'b' });
    await form.submit();

    expect(get(form.errors).title).toBe('taken');
    expect(get(form.command).error).toBeNull();
  });
});

describe('a session that changes', () => {
  it('reads again what is on screen, whose rows leave with who could see them', async () => {
    let user: { id: string } | null = { id: 'ada' };
    wire((method) => {
      if (method === 'session.get') return { user };

      return user
        ? [{ id: 'mine' }]
        : Object.assign(new Error('Sign in.'), { data: { code: 'UNAUTHORIZED' } });
    });
    hydrateSession({ user });
    const mine = track(useQuery(posts, 'mine' as never));
    await vi.waitFor(() => expect(get(mine).items).toHaveLength(1));

    user = null;
    await refreshSession();
    await vi.waitFor(() => expect(get(mine).items).toEqual([]));
    expect(get(mine).error?.code).toBe('UNAUTHORIZED');
  });
});
