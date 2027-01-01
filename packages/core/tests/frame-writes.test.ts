/** Inside `Transaction.run()`, only what the frame can take back runs. */
import { Key } from '../src/wire/Key.js';
import { describe, expect, it } from 'vitest';
import { Container } from '@fougere/container';
import { entity, primary, ref, text } from '@fougere/schema';
import {
  createApp,
  createLocalRunner,
  Findings,
  frond,
  Invocation,
  Logger,
  Repository,
  type Transaction,
} from '../src/index.js';
import { Frames, type FrameWorld } from '../src/module/frame/Frames.js';
import { sharedMemory } from './memory.js';

class User extends entity({ id: primary(), name: text() }) {}
class Post extends entity({ id: primary(), title: text() }) {}
class Note extends entity({
  id: primary(),
  body: text(),
  postId: ref(Post, { onDelete: 'cascade' }),
}) {}

class Writer {
  constructor(private posts: Repository<Post>) {}
  write() {
    return this.posts.create({ title: 'by a service' });
  }
}
class OtherHandler {
  async ping() {
    return 'pong';
  }
}

type Step = (
  framed: {
    create(row: object): Promise<unknown>;
    delete(id: string): Promise<boolean>;
  }[],
  writer: Writer,
  other: OtherHandler,
) => Promise<unknown>;

const boot = async (members: string[], step: Step) => {
  class TestHandler {
    constructor(
      private transaction: Transaction<unknown[]>,
      private writer: Writer,
      private other: OtherHandler,
    ) {}
    async run() {
      return this.transaction.run(async (framed) => {
        await step(framed as never, this.writer, this.other);
        throw new Error('panne');
      });
    }
  }
  const app = await createApp({
    storageFactory: sharedMemory(),
    fronds: [
      frond('blog', {
        entities: [User, Post, Note],
        providers: [{ ctor: Writer, deps: ['Repository<Post>'] }],
        handlers: [
          {
            ctor: TestHandler,
            deps: [Key.transaction(members), 'Writer', 'Facade<OtherHandler>'],
            operations: { run: { params: {} } },
          },
        ],
      }),
      frond('other', {
        handlers: [
          { ctor: OtherHandler, operations: { ping: { params: {}, output: 'string' } } },
        ],
      }),
    ],
  });
  await app.storageFor('post')!.create({ id: 'p1', title: 'kept' });
  await app.storageFor('note')!.create({ id: 'n1', body: 'kept', postId: 'p1' });

  return {
    app,
    run: () => createLocalRunner(app)({ address: 'test', op: 'run' }, Invocation.empty),
  };
};
const count = async (app: Awaited<ReturnType<typeof boot>>['app'], entity: string) =>
  (await app.storageFor(entity)!.list()).length;

describe('a write inside a frame', () => {
  it('through what run() hands is taken back, a cascade onto a listed entity with it', async () => {
    const { app, run } = await boot(['Post', 'Note'], async ([posts]) => {
      await posts!.create({ title: 'inside' });
      await posts!.delete('p1');
    });

    await expect(run()).rejects.toThrow('panne');
    expect([await count(app, 'post'), await count(app, 'note')]).toEqual([1, 1]);
    await app.dispose();
  });

  it.each<[string, string[], Step, RegExp]>([
    [
      'a service writing with its repository',
      ['Post'],
      (_, writer) => writer.write(),
      /post\.create\(\) does not go through what run\(\) hands inside Transaction<\[Post\]>/,
    ],
    [
      'an entity the frame does not list',
      ['Post'],
      ([posts]) => posts!.delete('p1'),
      /note\.delete\(\) does not go through what run\(\) hands.*listing Note/,
    ],
    [
      'a call to another frond',
      ['Post'],
      (_, __, other) => other.ping(),
      /other\.ping is called inside Transaction<\[Post\]>/,
    ],
  ])(
    'is refused when it is %s, and nothing stays',
    async (_what, members, step, refusal) => {
      const { app, run } = await boot(members, step);

      await expect(run()).rejects.toThrow(refusal);
      expect([await count(app, 'post'), await count(app, 'note')]).toEqual([1, 1]);
      await app.dispose();
    },
  );

  it('lands on its own once run() returned, like a write of any repository', async () => {
    let kept: { create(row: object): Promise<unknown> } | undefined;
    const { app, run } = await boot(['Post'], async ([posts]) => {
      kept ??= posts;
    });
    await run().catch(() => {});
    await kept!.create({ title: 'on its own' });

    expect(await count(app, 'post')).toBe(2);
    await app.dispose();
  });

  it('is refused at boot where no async context tells which transaction it belongs to', () => {
    const findings = new Findings(new Logger('test'));
    const world = {
      hasAsyncContext: false,
      findings,
      options: { storageFactory: sharedMemory() },
    } as unknown as FrameWorld;
    new Frames(world, new Container()).register([
      { key: Key.transaction(['Post']), filePath: 'PublishHandler.ts' },
    ]);

    expect(() => findings.settle()).toThrow(
      /transaction-without-async-context[\s\S]*nodejs_compat/,
    );
  });

  it('is refused at boot when the frame lists a class', async () => {
    await expect(
      createApp({
        storageFactory: sharedMemory(),
        fronds: [
          frond('blog', {
            entities: [Post],
            providers: [{ ctor: Writer, deps: ['Repository<Post>'] }],
            handlers: [
              {
                ctor: OtherHandler,
                deps: ['Transaction<[Post], [Writer]>'],
                operations: { ping: { params: {} } },
              },
            ],
          }),
        ],
      }),
    ).rejects.toThrow(/transaction-lists-a-class/);
  });

  it('lets the service write after run() returns', async () => {
    const { app } = await boot(['Post'], async () => undefined);
    await app.facadeFor('other')!.ping!();

    expect(await count(app, 'post')).toBe(1);
    await app.dispose();
  });
});
