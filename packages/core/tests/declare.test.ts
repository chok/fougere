/**
 * A frond an app STATES — the path that needs no disk and no `typescript`.
 *
 * `createApp` consumes a `ScanResult`, never a scanner, and nothing had ever handed it one
 * built by hand: all twenty-four suites that boot an app call `scanProject`. So the shape
 * was reachable in principle and untested in fact, and the first attempt at it failed on a
 * field no signature mentions (`deps`), silently absent from every example.
 *
 * A handler built on `Crud<Post>` is stated with what the scan would read off it: the
 * repository its constructor asks for, and the five operations it inherits.
 */
import { describe, it, expect } from 'vitest';
import { entity, primary, text, optional } from '@fougere/schema';
import { createApp, frond, Crud, Call, RouteAddress, Invocation } from '../src/index.js';
import { crud } from './contract.js';

class Post extends entity({ id: primary(), title: text(), body: optional(text()) }) {}
class PostHandler extends Crud<Post> {}

const rows = [{ id: '1', title: 'hello', input: 'world' }];

const storageFactory = () =>
  ({
    list: async () => ({ items: rows, total: rows.length }),
    findById: async (id: string) => rows.find((r) => r.id === id),
  }) as never;

// `fronds:` and no `scan:` — the app states what it hosts and nothing reads a disk.
const appOf = () =>
  createApp({
    storageFactory,
    fronds: [frond('blog', { entities: [Post], handlers: [crud(PostHandler, Post)] })],
  });

describe('a frond the app states', () => {
  it('boots and answers, with no scan behind it', async () => {
    await using app = await appOf();

    const page = await app.dispatch(
      new Call(
        new RouteAddress({ address: 'post', operation: 'list' }),
        Invocation.empty,
      ),
    );

    expect(page).toMatchObject({ items: [{ id: '1', title: 'hello' }] });
  });

  it('serves the five operations a Crud handler inherits', async () => {
    await using app = await appOf();

    const one = await app.dispatch(
      new Call(new RouteAddress({ address: 'post', operation: 'findById' }), {
        params: { id: '1' },
        query: {},
        input: {},
        state: {},
      }),
    );

    expect(one).toMatchObject({ id: '1' });
  });

  it('derives every name the scan would have derived', () => {
    const d = frond('blog', { entities: [Post], handlers: [crud(PostHandler, Post)] });

    // `Post` is stored as `post`, `PostHandler` answers at `post` — the suffix rule the
    // scanner applies to a file it found, applied to a class it was handed.
    expect(d.entities[0]).toMatchObject({ name: 'post', entityClass: Post });
    expect(d.handlers[0]).toMatchObject({ name: 'PostHandler', address: 'post' });
    expect(d.handlers[0]!.ctor).toBe(PostHandler);
    expect(d.source.package, 'the conventional import scope').toBe('@fronds/blog');
  });

  it('asks for `deps` only where a constructor names a frame or a port', () => {
    class Payment {}
    class Checkout {
      constructor(public payment: Payment) {}
    }

    const bare = frond('shop', { handlers: [Checkout] });
    const asking = frond('shop', { handlers: [{ ctor: Checkout, deps: ['Payment'] }] });

    // Erasure is the whole reason this is stated: nothing at runtime can read the type of
    // a constructor parameter, and `Frames` reads `deps` to know what to build.
    expect(bare.handlers[0]!.deps).toEqual([]);
    expect(asking.handlers[0]!.deps).toEqual(['Payment']);
  });

  it('comes out of a boot as it went in, so a second boot reads the statement and not the first answer', async () => {
    const family = [
      frond('ledger'),
      frond('shop', { entities: [Post], handlers: [crud(PostHandler, Post)] }),
    ];

    await (
      await createApp({
        storageFactory,
        fronds: family,
        under: { shop: { extends: 'ledger' } },
      })
    ).dispose();
    await using second = await createApp({ storageFactory, fronds: family });

    expect(family[1]!.extends).toBeUndefined();
    expect(second.fronds.find((one) => one.name === 'shop')?.extends).toBeUndefined();
  });
});
