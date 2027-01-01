import fronds from './fixtures/fronds.js';
import { describe, it, expect, vi } from 'vitest';
import {
  ErrorParser,
  createApp,
  createLocalRunner,
  createPeerRunner,
  CallValue,
  FougereError,
  ConflictError,
} from '../src/index.js';
import type { IdentityCard, StorageFactory } from '../src/index.js';
import { Invocation } from '../src/wire/Invocation.js';

// `price` is not decoration: ProductPresenter computes displayPrice from it, and a
// presenter now runs on every façade call — a row missing the field it reads is a bug.
const products = [{ id: '1', name: 'Fern', price: 12.5 }];
const fakeStorage = {
  list: vi.fn(async () => products),
  findById: vi.fn(async (id: string) => products.find((p) => p.id === id)),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};
const storageFactory: StorageFactory = () => fakeStorage as never;

describe('FougereError.fromJSON (dual of toJSON)', () => {
  it('survives a JSON round-trip with code, entity, operation, details intact', () => {
    const original = new ConflictError('already exists', {
      address: 'product',
      operation: 'create',
      details: { field: 'name' },
    });
    const revived = ErrorParser.parse(JSON.parse(JSON.stringify(original.toJSON())));
    expect(revived).toBeInstanceOf(FougereError);
    expect(revived.code).toBe('CONFLICT');
    expect(revived.message).toBe('already exists');
    expect(revived.address).toBe('product');
    expect(revived.operation).toBe('create');
    expect(revived.details).toEqual({ field: 'name' });
  });

  it('degrades an unknown code to INTERNAL_ERROR, keeping the original in details', () => {
    const revived = ErrorParser.parse({ code: 'MADE_UP', message: 'weird wire' });
    expect(revived.code).toBe('INTERNAL_ERROR');
    expect(revived.message).toBe('weird wire');
    expect(revived.details).toEqual({ originalCode: 'MADE_UP', details: undefined });
  });

  it('tolerates garbage input', () => {
    const revived = ErrorParser.parse('not even an object');
    expect(revived.code).toBe('INTERNAL_ERROR');
    expect(revived.message).toBe('Received something that is not an error');
    expect(revived.details).toEqual({ received: 'not even an object' });
  });
});

describe('createLocalRunner', () => {
  it('executes a façade operation', async () => {
    const app = await createApp({ fronds, storageFactory });
    const run = createLocalRunner(app);
    const result = await run({ address: 'product', op: 'list' }, Invocation.empty);
    // The row, plus what ProductPresenter computes from it. The façade enriches now —
    // it used to be the projections' job alone, so `useQuery` saw none of it.
    expect(result).toEqual([
      { ...products[0], displayPrice: '$12.50', isExpensive: false },
    ]);
    await app.dispose();
  });

  it('rejects an unknown operation with a typed NOT_FOUND', async () => {
    const app = await createApp({ fronds, storageFactory });
    const run = createLocalRunner(app);
    const failure = run({ address: 'product', op: 'explode' }, Invocation.empty);
    await expect(failure).rejects.toBeInstanceOf(FougereError);
    await expect(failure).rejects.toMatchObject({
      code: 'NOT_FOUND',
      address: 'product',
      operation: 'explode',
    });
    await app.dispose();
  });

  it('rejects an entity it does not host with a typed NOT_FOUND, never a forward', async () => {
    const app = await createApp({ fronds, storageFactory });
    const run = createLocalRunner(app);
    await expect(
      run({ address: 'unicorn', op: 'list' }, Invocation.empty),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', address: 'unicorn' });
    await app.dispose();
  });

  /**
   * `rpc` is the facade for what the app says about ITSELF, and it is a registry — which is
   * what lets an optional package declare a reading core does not hold.
   */
  describe('the rpc facade', () => {
    it('names what it serves when an op is unknown — how a missing package reads', async () => {
      await using app = await createApp({ fronds, storageFactory });
      const run = createLocalRunner(app);
      // The whole degradation for `@fougere/observability` not being wired: the op it
      // would have declared is simply not there, and the refusal says what is.
      await expect(
        run({ address: 'rpc', op: 'topology' }, Invocation.empty),
      ).rejects.toMatchObject({
        code: 'NOT_FOUND',
        address: 'rpc',
        operation: 'topology',
      });
      await expect(
        run({ address: 'rpc', op: 'topology' }, Invocation.empty),
      ).rejects.toThrow(
        /Unknown rpc operation 'topology'\. It serves discover, holds, dependents, refuses, forget, release\./,
      );
    });

    it('serves what a package declared to another process, and to no one else', async () => {
      await using app = await createApp({ fronds, storageFactory });
      app.serveRpc('topology', () => ({
        fronds: [{ frond: 'catalog', placement: 'local' }],
      }));

      expect(
        await createPeerRunner(app)({ address: 'rpc', op: 'topology' }, Invocation.empty),
      ).toEqual({ fronds: [{ frond: 'catalog', placement: 'local' }] });
      await expect(
        createLocalRunner(app)({ address: 'rpc', op: 'topology' }, Invocation.empty),
      ).rejects.toThrow(/rpc\.topology is spoken between processes/);
    });

    it('refuses a second declaration rather than replacing the first', async () => {
      await using app = await createApp({ fronds, storageFactory });
      app.serveRpc('topology', () => 1);
      // Two packages claiming one name would make the answer depend on wiring order.
      expect(() => app.serveRpc('topology', () => 2)).toThrow(
        /The rpc operation 'topology' is already served/,
      );
      // And the card cannot be taken over, because it is in the same registry.
      expect(() => app.serveRpc('discover', () => 'mine')).toThrow(
        /The rpc operation 'discover' is already served/,
      );
    });
  });

  it('serves the identity card on rpc.discover, JSON-serializable', async () => {
    const app = await createApp({ fronds, storageFactory });
    const run = createLocalRunner(app);
    const card = (await run(
      { address: 'rpc', op: 'discover' },
      Invocation.empty,
    )) as IdentityCard;

    const frondNames = card.fronds.map((f) => f.name).sort();
    expect(frondNames).toEqual(['catalog', 'inventory', 'orders']);

    const catalog = card.fronds.find((f) => f.name === 'catalog')!;
    const product = catalog.facades.find((e) => e.name === 'product')!;
    expect(product.ops.map((o) => o.name)).toEqual(
      expect.arrayContaining(['list', 'findById', 'search']),
    );
    // Every op of `product` answers a view, never the entity: its shape is not published.
    expect(catalog.entities).toEqual([]);

    // An op carries its terms, not just its name: what it is for (the author's own
    // doc sentence), what it takes, and whether it reads or writes.
    const search = product.ops.find((o) => o.name === 'search')!;
    expect(search.description).toBe('Find products by name.');
    expect(search.kind).toBe('query');
    expect(search.input).toBeTruthy();

    const list = product.ops.find((o) => o.name === 'list')!;
    expect(list.kind).toBe('query');
    expect(list.description).toBeUndefined();

    // The card is a wire document — it must survive JSON as-is.
    expect(JSON.parse(JSON.stringify(card))).toEqual(card);
    await app.dispose();
  });

  it('rejects an unknown rpc operation', async () => {
    const app = await createApp({ fronds, storageFactory });
    const run = createLocalRunner(app);
    await expect(
      run({ address: 'rpc', op: 'selfdestruct' }, Invocation.empty),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await app.dispose();
  });
});

describe('CallValue (fabrication of the call value)', () => {
  it('class + verb: designation from the class name', () => {
    class Post {}
    const { call, invocation } = new CallValue(Post, 'list', { query: { limit: '5' } });
    expect(call).toEqual({ address: 'post', op: 'list' });
    expect(invocation).toEqual({ ...Invocation.empty, query: { limit: '5' } });
  });

  it('raw call passes through untouched', () => {
    const { call, invocation } = new CallValue(
      { address: 'product', op: 'search' },
      { params: { id: '1' }, input: { q: 'fern' } },
    );
    expect(call).toEqual({ address: 'product', op: 'search' });
    expect(invocation).toEqual({
      ...Invocation.empty,
      params: { id: '1' },
      input: { q: 'fern' },
    });
  });

  it('no input completes to the empty invocation', () => {
    class Post {}
    expect(new CallValue(Post, 'list').invocation).toEqual(Invocation.empty);
    expect(new CallValue({ address: 'post', op: 'list' }).invocation).toEqual(
      Invocation.empty,
    );
  });
});
