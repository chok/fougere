import fronds from './fixtures/fronds.js';
import { describe, it, expect, vi } from 'vitest';
import {
  ErrorParser,
  createApp,
  createLocalRunner,
  createAppRunner,
  FougereError,
} from '../src/index.js';
import type { App, StorageFactory, Transport } from '../src/index.js';
import type { SchemaView } from '@fougere/schema';
import { Invocation } from '../src/wire/Invocation.js';

// `price` feeds ProductPresenter.displayPrice — the presenter runs on every call now.
const products = [
  { id: '1', name: 'Fern', price: 12.5 },
  { id: '2', name: 'Moss', price: 320 },
];
const fakeStorage = {
  list: vi.fn(async () => products),
  findById: vi.fn(async (id: string) => products.find((p) => p.id === id)),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};
const storageFactory: StorageFactory = () => fakeStorage as never;

/**
 * In-memory wire — an honest stand-in for HTTP: everything crosses as JSON,
 * both directions, errors included. What this wire can't carry, HTTP can't either.
 */
const asWire =
  (runner: Transport): Transport =>
  async (call, invocation) => {
    const sent = JSON.parse(JSON.stringify({ call, invocation }));
    try {
      return JSON.parse(JSON.stringify(await runner(sent.call, sent.invocation)));
    } catch (err) {
      if (err instanceof FougereError) {
        throw ErrorParser.parse(JSON.parse(JSON.stringify(err.toJSON())));
      }
      throw err;
    }
  };

async function bootHost(): Promise<App> {
  return createApp({ fronds, storageFactory });
}

async function bootConsumer(host: App, transportSpy?: Transport): Promise<App> {
  return createApp({
    fronds: [],
    remotes: { catalog: 'mem://host' },
    remoteTransport: () => transportSpy ?? asWire(createLocalRunner(host)),
  });
}

/**
 * What this process said, read where it lands. `onLog` used to hand a sink here; a line is
 * an event now, and the console is what a process with no destination declared still writes.
 */
function saying(): { lines: string[]; stop: () => void } {
  const lines: string[] = [];
  const spies = (['debug', 'info', 'warn', 'error'] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation((...said: unknown[]) => {
      lines.push(said.join(' '));
    }),
  );

  return {
    lines,
    stop: () => {
      for (const spy of spies) spy.mockRestore();
    },
  };
}

describe('a named surface across a process', () => {
  it('refuses the one no process states', async () => {
    await using host = await bootHost();
    await using consumer = await bootConsumer(host);

    await expect(consumer.facadeFor('product', 'admin')!.list!()).rejects.toThrow(
      /answers on the surface 'admin'/,
    );
  });

  it('says nothing when no remote is declared — the surface is simply absent', async () => {
    const { lines, stop } = saying();
    const host = await bootHost();

    expect(host.facadeFor('nothing', 'admin')).toBeUndefined();
    stop();
    expect(lines.filter((line) => line.includes("'admin'"))).toEqual([]);

    await host.dispose();
  });
});

describe('remote façade (repli)', () => {
  it('executes remotely with parity — code against code, door against door', async () => {
    const host = await bootHost();
    const consumer = await bootConsumer(host);

    // Code holds the facade: the rows as the handler answered them, on either side.
    const facade = consumer.resolve<Record<string, () => Promise<unknown>>>(
      'Facade<ProductHandler>',
    );
    const local = host.resolve<Record<string, () => Promise<unknown>>>(
      'Facade<ProductHandler>',
    );
    expect(await facade.list!()).toEqual(JSON.parse(JSON.stringify(await local.list!())));
    expect(await facade.list!()).toEqual(products);

    // A door sends a call: the presenter's fields, computed where the frond is hosted and
    // carried across untouched.
    const door = await createAppRunner(consumer)(
      { address: 'product', op: 'list' },
      Invocation.empty,
    );
    const hosted = await createLocalRunner(host)(
      { address: 'product', op: 'list' },
      Invocation.empty,
    );
    expect(door).toEqual(JSON.parse(JSON.stringify(hosted)));
    expect(door).toEqual(
      products.map((p) => ({
        ...p,
        displayPrice: `$${p.price.toFixed(2)}`,
        isExpensive: p.price > 100,
      })),
    );

    await consumer.dispose();
    await host.dispose();
  });

  /**
   * The facade the browser actually knocks on: `createAppRunner`, not the façade object.
   * Every other test here calls `facade.list()` directly, which only exercises the
   * proxy's `get` trap — so a stand-in that answered `get` but denied `hasOwn` passed
   * them all while every real split call came back `Unknown operation`. The runner
   * checks `Object.hasOwn` before calling; the traps must agree.
   */
  it('answers through the app runner — the path the browser endpoint takes', async () => {
    const host = await bootHost();
    const consumer = await bootConsumer(host);

    const run = createAppRunner(consumer);
    expect(await run({ address: 'product', op: 'list' }, Invocation.empty)).toMatchObject(
      [
        { id: '1', displayPrice: '$12.50' },
        { id: '2', displayPrice: '$320.00' },
      ],
    );

    // What the proxy must NOT claim: Object.prototype's own names are not operations.
    await expect(
      run({ address: 'product', op: 'constructor' }, Invocation.empty),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });

    await consumer.dispose();
    await host.dispose();
  });

  it('carries the arguments — findById sends its id across the wire', async () => {
    const host = await bootHost();
    const consumer = await bootConsumer(host);

    const facade = consumer.resolve<Record<string, (id: string) => Promise<unknown>>>(
      'Facade<ProductHandler>',
    );
    expect(await facade.findById!('2')).toEqual({ id: '2', name: 'Moss', price: 320 });

    // A miss is null on every transport — undefined has no wire form.
    expect(await facade.findById!('nope')).toBeNull();

    await consumer.dispose();
    await host.dispose();
  });

  it('a FougereError crosses typed — code, entity, operation intact', async () => {
    const host = await bootHost();
    const consumer = await bootConsumer(host);

    const facade = consumer.resolve<
      Record<string, (...args: unknown[]) => Promise<unknown>>
    >('Facade<ProductHandler>');
    const failure = facade.explode!();
    await expect(failure).rejects.toBeInstanceOf(FougereError);
    await expect(failure).rejects.toMatchObject({
      code: 'NOT_FOUND',
      address: 'product',
      operation: 'explode',
    });

    await consumer.dispose();
    await host.dispose();
  });

  it('an entity no declared remote hosts fails typed at first call, not at resolve', async () => {
    const host = await bootHost();
    const consumer = await bootConsumer(host);

    const facade = consumer.resolve<
      Record<string, (...args: unknown[]) => Promise<unknown>>
    >('Facade<UnicornHandler>');
    await expect(facade.list!()).rejects.toMatchObject({
      code: 'NOT_FOUND',
      address: 'unicorn',
    });

    await consumer.dispose();
    await host.dispose();
  });

  it('an unreachable remote fails SERVICE_UNAVAILABLE and names it', async () => {
    const host = await bootHost();
    const dead: Transport = async () => {
      throw new TypeError('fetch failed');
    };
    const consumer = await bootConsumer(host, dead);

    const facade = consumer.resolve<
      Record<string, (...args: unknown[]) => Promise<unknown>>
    >('Facade<ProductHandler>');
    const failure = facade.list!();
    await expect(failure).rejects.toBeInstanceOf(FougereError);
    await expect(failure).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    await expect(failure).rejects.toThrow(/catalog/);

    await consumer.dispose();
    await host.dispose();
  });

  it('discovers once — the identity card is cached across calls', async () => {
    const host = await bootHost();
    const wire = asWire(createLocalRunner(host));
    const spy = vi.fn(wire);
    const consumer = await bootConsumer(host, spy);

    const facade = consumer.resolve<
      Record<string, (...args: unknown[]) => Promise<unknown>>
    >('Facade<ProductHandler>');
    await facade.list!();
    await facade.list!();
    await facade.findById!('1');

    const discoverCalls = spy.mock.calls.filter(
      ([call]) => call.address === 'rpc' && call.op === 'discover',
    );
    expect(discoverCalls).toHaveLength(1);

    await consumer.dispose();
    await host.dispose();
  });

  it('the façade is not a thenable — awaiting resolve() stays safe', async () => {
    const host = await bootHost();
    const consumer = await bootConsumer(host);
    const facade = await Promise.resolve(
      consumer.resolve<Record<string, Function>>('Facade<ProductHandler>'),
    );
    expect(facade).toBeDefined();
    expect('list' in facade).toBe(true);
    expect(Object.hasOwn(facade, 'list')).toBe(true);
    expect(facade.then).toBeUndefined();
    expect(facade.constructor).toBeUndefined();
    expect(facade.toJSON).toBeUndefined();
    expect(JSON.stringify(facade)).toBe('{}');
    await consumer.dispose();
    await host.dispose();
  });

  it('without remotes, an unknown handler still fails fast at resolve', async () => {
    const app = await createApp({ fronds: [] });
    expect(() => app.resolve('Facade<ProductHandler>')).toThrow(/is not in this process/);
    await app.dispose();
  });

  it('refuses a remote whose identity card cannot be walked, naming it', async () => {
    const app = await createApp({
      fronds: [],
      remotes: { catalog: 'http://catalog.test' },
      remoteTransport: () => async () => ({ fronds: [{ name: 'blog' }] }) as never,
    });
    // `card.fronds is not iterable` was what this produced: a TypeError naming neither
    // the remote nor its address, on the one path where the value came from another process.
    await expect(
      createAppRunner(app)({ address: 'post', op: 'list' }, Invocation.empty),
    ).rejects.toThrow(
      /Remote 'catalog' \(http:\/\/catalog.test\).*fronds\.'blog': "facades" is missing\. Check/s,
    );
  });

  it('schemaFor reconstructs a live, validating schema for an entity with no local class', async () => {
    const host = await bootHost();
    // emptyRoot: the consumer scans NOTHING — no Item.ts exists anywhere in
    // this app. Everything it knows about 'item' comes off the wire.
    const consumer = await bootConsumer(host);

    // `schemaFor` promises `SchemaView` — the minimum an adapter needs, and all a
    // hand-rolled `{ getFields() }` entity can honour. This one came off the wire and
    // through `Card.toSchema()`, which builds a real schema constructor, so it validates.
    const Item = (await consumer.schemaFor('item')) as SchemaView;

    expect(Object.keys(Item.getFields())).toEqual(['id', 'name', 'quantity']);

    const nameless = Item.validate({ quantity: 1 });
    expect(nameless.success).toBe(false);
    if (!nameless.success) expect(nameless.errors[0]).toMatchObject({ path: ['name'] });

    const strayField = Item.validate({ name: 'Fern', quantity: 5, color: 'green' });
    expect(strayField.success).toBe(false);
    if (!strayField.success)
      expect(strayField.errors[0]!.message).toMatch(/Unknown field/);

    // id is auto-generated ({generate}) — a create payload need not supply it.
    const valid = Item.validate({ name: 'Fern', quantity: 5 });
    expect(valid.success).toBe(true);

    // `product` is stored there too, and no operation takes or answers it: its shape stays home.
    await expect(consumer.schemaFor('product')).rejects.toThrow(
      /product is not stored by this process or any remote/,
    );

    await consumer.dispose();
    await host.dispose();
  });

  it('schemaFor returns the local entityClass directly — no reconstruction, no network', async () => {
    const host = await bootHost();
    const Product = await host.schemaFor('product');
    // The host scanned Product.ts itself: same identity as the frond descriptor.
    expect(Product).toBe(
      host.fronds
        .find((f) => f.name === 'catalog')!
        .entities.find((e) => e.name === 'product')!.entityClass,
    );
    await host.dispose();
  });

  it('schemaFor rejects an entity nothing declares, local or remote', async () => {
    const app = await createApp({ fronds: [] });
    await expect(app.schemaFor('unicorn')).rejects.toThrow(/is not in this process/);
    await app.dispose();
  });

  it('a remote declaration wins over local presence — metadata stays, hosting moves', async () => {
    const host = await bootHost();
    // Same fixtures on disk, but catalog is declared remote: the frond must be
    // scanned (bridges route with app.fronds) yet not hosted locally.
    const consumer = await createApp({
      fronds,
      storageFactory,
      remotes: { catalog: 'mem://host' },
      remoteTransport: () => asWire(createLocalRunner(host)),
    });

    expect(consumer.fronds.map((f) => f.name)).toContain('catalog');
    expect(consumer.container.has('Facade<ProductHandler>')).toBe(false);

    const facade = consumer.resolve<
      Record<string, (...args: unknown[]) => Promise<unknown>>
    >('Facade<ProductHandler>');
    expect(await facade.list!()).toMatchObject([{ id: '1' }, { id: '2' }]);

    await consumer.dispose();
    await host.dispose();
  });
});

/**
 * The half of the collision that `assertOneOwnerPerKey` cannot reach.
 *
 * The boot refuses two LOCAL fronds claiming one facade key, and skips fronds declared
 * remote because they register nothing locally. So the same collision survived across the
 * wire — and it kept the OTHER duplicate: in process `registerValue` let the last frond
 * loaded win, here `if (!byEntity.has(...))` let the first card received win. One
 * application, two topologies, two different handlers answering.
 */
describe('two remotes serving one entity', () => {
  /** A remote that answers `rpc.discover` with one facade of the given name, and nothing else. */
  const serving =
    (frond: string, facade: string): Transport =>
    async (call) => {
      if (call.address === 'rpc') {
        return {
          fronds: [
            {
              name: frond,
              entities: [],
              facades: [
                { name: facade, ops: [{ name: 'list', kind: 'query', params: [] }] },
              ],
              events: [],
            },
          ],
        };
      }

      return [];
    };

  it('is refused, and the message names both', async () => {
    await using consumer = await createApp({
      fronds: [],
      remotes: { east: 'mem://east', west: 'mem://west' },
      remoteTransport: (url) =>
        url.endsWith('east')
          ? serving('catalog', 'product')
          : serving('stock', 'product'),
    });

    const facade = consumer.resolve<Record<string, () => Promise<unknown>>>(
      'Facade<ProductHandler>',
    );
    // Routing is lazy, so the refusal lands on the first call that misses — the same
    // place every other routing answer lands.
    await expect(facade.list!()).rejects.toThrow(
      /Two remotes serve 'product': 'east' and 'west'/,
    );
  });

  it('reads two fronds placed at one address as the one process they are', async () => {
    const shelf: Transport = async (call) =>
      call.address === 'rpc'
        ? {
            fronds: [
              {
                name: 'catalog',
                entities: [],
                facades: [
                  { name: 'product', ops: [{ name: 'list', kind: 'query', params: [] }] },
                ],
                events: [],
              },
              {
                name: 'pricing',
                entities: [],
                facades: [
                  { name: 'price', ops: [{ name: 'list', kind: 'query', params: [] }] },
                ],
                events: [],
              },
            ],
          }
        : [];

    await using consumer = await createApp({
      fronds: [],
      remotes: { catalog: 'mem://shelf', pricing: 'mem://shelf' },
      remoteTransport: () => shelf,
    });

    const facade = consumer.resolve<Record<string, () => Promise<unknown>>>(
      'Facade<ProductHandler>',
    );
    await expect(facade.list!()).resolves.toEqual([]);
  });

  it('says the same thing whichever remote answers first', async () => {
    // The old loop read each card inside `Promise.all`, so the winner was whoever
    // replied first. Indexing now follows the order `remotes:` declares, which is the
    // only order a reader can predict from their own config.
    const slowEast: Transport = async (call) => {
      await new Promise((r) => setTimeout(r, 20));

      return serving('catalog', 'product')(call, Invocation.empty);
    };

    await using consumer = await createApp({
      fronds: [],
      remotes: { east: 'mem://east', west: 'mem://west' },
      remoteTransport: (url) =>
        url.endsWith('east') ? slowEast : serving('stock', 'product'),
    });

    const facade = consumer.resolve<Record<string, () => Promise<unknown>>>(
      'Facade<ProductHandler>',
    );
    await expect(facade.list!()).rejects.toThrow(/'east' and 'west'/);
  });

  it('leaves a name only one of them serves alone', async () => {
    await using consumer = await createApp({
      fronds: [],
      remotes: { east: 'mem://east', west: 'mem://west' },
      remoteTransport: (url) =>
        url.endsWith('east') ? serving('catalog', 'product') : serving('stock', 'crate'),
    });

    const facade =
      consumer.resolve<Record<string, () => Promise<unknown>>>('Facade<CrateHandler>');
    await expect(facade.list!()).resolves.toEqual([]);
  });
});
