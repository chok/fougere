import { describe, expect, it } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import {
  createApp,
  createAppRunner,
  createPeerRunner,
  frond,
  Invocation,
} from '../src/index.js';
import { AppCard } from '../src/boot/AppCard.js';
import { event, op } from './contract.js';
import { memory } from './memory.js';

class Post extends entity({ id: primary(), title: text() }) {}

class PostHandler {
  async list(): Promise<Post[]> {
    return [];
  }
}

const PublicPostHandler = class PostHandler {
  async feed(): Promise<Post[]> {
    return [];
  }
};

const fronds = [
  frond('blog', {
    entities: [Post],
    surfaces: { public: ['post'] },
    handlers: [
      {
        ctor: PostHandler,
        operations: { list: op({ output: Post, cardinality: 'many' }) },
      },
    ],
  }),
];

describe('a card says what a surface answers', () => {
  it('announces the operations the surface answers through the default facade', async () => {
    await using app = await createApp({ fronds, storageFactory: memory });
    const answered = Object.keys(app.facadeFor('post', 'public') ?? {});
    const announced = AppCard.write(app, 'public').fronds[0]!.facades.flatMap((facade) =>
      facade.ops.map((one) => one.name),
    );

    expect(answered).toEqual(['list']);
    expect(announced).toEqual(answered);
  });

  it('announces nothing on a surface that does not name the address', async () => {
    await using app = await createApp({ fronds, storageFactory: memory });

    expect(app.facadeFor('post', 'admin')).toBeUndefined();
    expect(AppCard.write(app, 'admin').fronds[0]!.facades).toEqual([]);
  });

  it('answers and announces a handler of its own, whether `surfaces:` names the address or not', async () => {
    const dedicated = [
      frond('blog', {
        entities: [Post],
        surfaces: { public: [] },
        handlers: [
          {
            ctor: PostHandler,
            operations: { list: op({ output: Post, cardinality: 'many' }) },
          },
          {
            ctor: PublicPostHandler,
            surface: 'public',
            operations: { feed: op({ output: Post, cardinality: 'many' }) },
          },
        ],
      }),
    ];
    await using app = await createApp({ fronds: dedicated, storageFactory: memory });
    const announced = AppCard.write(app, 'public').fronds[0]!.facades.flatMap((facade) =>
      facade.ops.map((one) => one.name),
    );

    expect(Object.keys(app.facadeFor('post', 'public') ?? {})).toEqual(['feed']);
    expect([...app.operationsFor('post', 'public')!.keys()]).toEqual(['feed']);
    expect(announced).toEqual(['feed']);
  });

  it('keeps the same card after a remote lookup for a missing operation', async () => {
    await using other = await createApp({ fronds: [] });
    await using app = await createApp({
      fronds,
      storageFactory: memory,
      remotes: { other: 'mem://other' },
      remoteTransport: () => createPeerRunner(other),
    });
    const call = createAppRunner(app);
    const before = AppCard.write(app);

    expect(before.fronds[0]!.facades[0]!.ops.map((one) => one.name)).toEqual(['list']);
    await expect(
      call({ address: 'post', op: 'missing' }, Invocation.empty),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(AppCard.write(app)).toEqual(before);
  });

  it('answers a named surface another process serves, and leaves it off the card of this one', async () => {
    class HealthHandler {
      async check(): Promise<string> {
        return 'up';
      }
    }

    const monitoring = [
      frond('monitoring', {
        surfaces: { public: ['Health'] },
        handlers: [{ ctor: HealthHandler, operations: { check: op() } }],
      }),
    ];
    await using host = await createApp({ fronds: monitoring });
    await using app = await createApp({
      fronds: monitoring,
      remotes: { monitoring: 'mem://host' },
      remoteTransport: () => createPeerRunner(host),
    });

    const check = { address: 'health', op: 'check' };

    await expect(createAppRunner(host, 'public')(check, Invocation.empty)).resolves.toBe(
      'up',
    );
    await expect(createAppRunner(app, 'public')(check, Invocation.empty)).resolves.toBe(
      'up',
    );
    await expect(
      createAppRunner(app, 'admin')(check, Invocation.empty),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(app.facadeFor('health', 'admin')).toBeUndefined();
    expect(app.operationsFor('health', 'public')!.get('check')!.placement).toBe('remote');
    expect(AppCard.write(app, 'public').fronds.flatMap((one) => one.facades)).toEqual([]);
  });

  it('keeps a listener on the process card and leaves it off the page card', async () => {
    class PolishHandler {
      async finish(post: Post): Promise<Post> {
        return post;
      }
    }

    const linked = [
      frond('blog', {
        entities: [Post],
        surfaces: { public: ['polish'] },
        handlers: [
          {
            ctor: PolishHandler,
            operations: { finish: op({ args: [event('post', 'post')] }) },
          },
        ],
      }),
    ];
    await using app = await createApp({ fronds: linked, storageFactory: memory });
    const announced = AppCard.write(app, 'public').fronds[0]!.facades.flatMap((facade) =>
      facade.ops.map((one) => one.name),
    );

    expect(announced).toEqual(['finish']);
    expect(AppCard.write(app, 'public', 'page').fronds[0]!.facades).toEqual([]);
  });

  it('lets a peer discover the host of an address even when another process has its descriptor', async () => {
    await using host = await createApp({ fronds, storageFactory: memory });
    await using gateway = await createApp({
      fronds: [...fronds, frond('gateway')],
      remotes: { blog: 'mem://host' },
      remoteTransport: () => createPeerRunner(host),
    });
    await using peer = await createApp({
      fronds: [],
      remotes: { blog: 'mem://host', gateway: 'mem://gateway' },
      remoteTransport: (url) => createPeerRunner(url === 'mem://host' ? host : gateway),
    });
    const list = { address: 'post', op: 'list' };

    await expect(createAppRunner(peer)(list, Invocation.empty)).resolves.toEqual([]);
    await expect(createAppRunner(gateway)(list, Invocation.empty)).resolves.toEqual([]);
    expect(AppCard.write(gateway).fronds.flatMap((one) => one.facades)).toEqual([]);
  });

  it('keeps the local default contract when a remote has a dedicated handler on the same surface', async () => {
    const reader = frond('reader', {
      handlers: [
        {
          ctor: PublicPostHandler,
          surface: 'public',
          operations: { feed: op({ output: Post, cardinality: 'many' }) },
        },
      ],
    });
    await using host = await createApp({ fronds: [reader] });
    await using app = await createApp({
      fronds: [...fronds, reader],
      storageFactory: memory,
      remotes: { reader: 'mem://host' },
      remoteTransport: () => createPeerRunner(host),
    });
    const card = AppCard.write(app, 'public');

    expect(Object.keys(app.facadeFor('post', 'public') ?? {})).toEqual(['list']);
    expect([...app.operationsFor('post', 'public')!.keys()]).toEqual(['list']);
    expect(
      card.fronds[0]!.facades.flatMap((facade) => facade.ops.map((one) => one.name)),
    ).toEqual(['list']);
    expect(card.fronds[1]!.facades).toEqual([]);
  });

  it('refuses the boot when two fronds answer one address, each on a surface of its own', async () => {
    const office = frond('office', {
      handlers: [
        {
          ctor: PostHandler,
          surface: 'admin',
          operations: { list: op({ output: Post, cardinality: 'many' }) },
        },
      ],
    });

    await expect(
      createApp({ fronds: [office, ...fronds], storageFactory: memory }),
    ).rejects.toThrow(/frond-key-taken.*'office' and 'blog'/s);
  });

  it('lists, when an address is missing, every address the surface answers', async () => {
    await using app = await createApp({ fronds, storageFactory: memory });
    const missing = createPeerRunner(app, 'public')(
      { address: 'nobody', op: 'list' },
      Invocation.empty,
    );

    await expect(missing).rejects.toThrow(
      /'nobody' is not served on surface 'public'\. Served here: post\./,
    );
  });
});
