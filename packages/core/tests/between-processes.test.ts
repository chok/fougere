/** What a process knows of another one: a listener added while it runs, a surface, an event whose shape moved. */
import { entity, primary, text } from '@fougere/schema';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createApp,
  createAppRunner,
  createPeerRunner,
  type App,
  type Emit,
  Event,
  frond,
  Invocation,
  type Transport,
} from '../src/index.js';
import { op } from './contract.js';
import { memory } from './memory.js';

class PostPublished extends entity({ id: primary(), title: text() }) {}
class Post extends entity({ id: primary(), title: text() }) {}

class PostHandler {
  constructor(private published: Emit<PostPublished>) {}

  async publish(): Promise<string> {
    await this.published({ title: 'Pnin' });

    return 'published';
  }
}

const json = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const wire =
  (app: () => App): Transport =>
  async (call, invocation) =>
    json(await createPeerRunner(app())(json(call), json(invocation)));

const publisher = (remotes: Record<string, string>, transport: Transport) =>
  createApp({
    fronds: [
      frond('blog', {
        entities: [PostPublished],
        handlers: [
          {
            ctor: PostHandler,
            deps: ['Emit<PostPublished>'],
            operations: { publish: { params: {}, output: 'string' } },
          },
        ],
      } as never),
    ],
    remotes,
    remoteTransport: () => transport,
  });

const publish = (app: App) =>
  createAppRunner(app)({ address: 'post', op: 'publish' }, Invocation.empty);

function listening(heard: string[]) {
  class MailHandler {
    async send(post: PostPublished): Promise<void> {
      heard.push(post.title);
    }
  }

  return frond('mail', {
    entities: [PostPublished],
    handlers: [
      {
        ctor: MailHandler,
        operations: { send: { params: { post: Event(PostPublished) } } },
      },
    ],
  } as never);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('a process that is started again', () => {
  it('is handed the events it began to listen to, once its card is old', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const heard: string[] = [];
    await using before = await createApp({ fronds: [] });
    await using after = await createApp({ fronds: [listening(heard)] });
    let running = before;
    await using app = await publisher(
      { mail: 'mem://mail' },
      wire(() => running),
    );

    await publish(app);
    running = after;
    vi.setSystemTime(Date.now() + 31_000);
    await publish(app);

    await vi.waitFor(() => {
      expect(heard).toEqual(['Pnin']);
    });
  });

  it('keeps the card it had when it does not answer, so its listener fails instead of being forgotten', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const heard: string[] = [];
    await using mail = await createApp({ fronds: [listening(heard)] });
    let down = false;
    const answering = wire(() => mail);
    await using app = await publisher({ mail: 'mem://mail' }, (call, invocation) =>
      down ? Promise.reject(new Error('refused')) : answering(call, invocation),
    );

    await publish(app);
    await vi.waitFor(() => {
      expect(heard).toHaveLength(1);
    });
    down = true;
    vi.setSystemTime(Date.now() + 31_000);
    await publish(app);

    await vi.waitFor(() => {
      expect(error.mock.calls.flat().join(' ')).toContain('postPublished → mail.send');
    });
  });

  it('is asked once and hears an event once, however many fronds it runs', async () => {
    const heard: string[] = [];
    await using mail = await createApp({ fronds: [listening(heard)] });
    const asked = vi.fn(wire(() => mail));
    await using app = await publisher({ mail: 'mem://both', other: 'mem://both' }, asked);

    await publish(app);
    await vi.waitFor(() => {
      expect(heard).not.toHaveLength(0);
    });

    expect(asked.mock.calls.map(([call]) => `${call.address}.${call.op}`)).toEqual([
      'rpc.discover',
      'mail.send',
    ]);
    expect(heard).toEqual(['Pnin']);
  });
});

class NoteHandler {
  async list(): Promise<{ id: string; title: string }[]> {
    return [{ id: '1', title: 'whole' }];
  }
}
const PublicNoteHandler = class NoteHandler {
  async list(): Promise<{ id: string; title: string }[]> {
    return [{ id: '1', title: 'public' }];
  }
};
const list = { list: op({ output: Post, cardinality: 'many' }) };
const notes = () => [
  frond('notes', {
    entities: [Post],
    handlers: [
      { ctor: NoteHandler, operations: list },
      { ctor: PublicNoteHandler, surface: 'public', operations: list },
    ],
  }),
];
const noteList = { address: 'note', op: 'list' };

describe('a named surface of a frond in another process', () => {
  const far = (fronds: ReturnType<typeof notes>, asked: Transport) =>
    createApp({
      fronds,
      remotes: { notes: 'mem://notes' },
      remoteTransport: () => asked,
    });

  it.each([
    ['with its code here', notes],
    ['known by its card alone', () => []],
  ])('answers as it does in one process, %s', async (_name, fronds) => {
    await using host = await createApp({ fronds: notes(), storageFactory: memory });
    await using app = await far(
      fronds(),
      wire(() => host),
    );
    const here = await createAppRunner(host, 'public')(noteList, Invocation.empty);

    expect(json(here)).toEqual([{ id: '1', title: 'public' }]);
    expect(await createAppRunner(app, 'public')(noteList, Invocation.empty)).toEqual(
      here,
    );
    expect(await app.facadeFor('note', 'public')!.list!()).toEqual(here);
    expect(await createAppRunner(app)(noteList, Invocation.empty)).toEqual([
      { id: '1', title: 'whole' },
    ]);
  });

  it('refuses a surface no process states without asking for it', async () => {
    await using host = await createApp({ fronds: notes(), storageFactory: memory });
    const asked = vi.fn(wire(() => host));
    await using app = await far([], asked);
    const admin = createAppRunner(app, 'admin');

    await expect(admin(noteList, Invocation.empty)).rejects.toThrow(/surface 'admin'/);
    await expect(admin(noteList, Invocation.empty)).rejects.toThrow(/surface 'admin'/);
    expect(asked).toHaveBeenCalledOnce();
  });

  it('lets no page name a surface in the address it calls', async () => {
    await using host = await createApp({ fronds: notes(), storageFactory: memory });
    await using app = await far(
      [],
      wire(() => host),
    );
    const smuggled = { address: 'public:note', op: 'list' };

    await expect(createAppRunner(host)(smuggled, Invocation.empty)).rejects.toMatchObject(
      { kind: 'NOT_FOUND' },
    );
    await expect(createAppRunner(app)(smuggled, Invocation.empty)).rejects.toMatchObject({
      kind: 'NOT_FOUND',
    });
  });
});

describe('an event whose sender declares one field more', () => {
  it('is read without it, and says once what was left out', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const heard: string[] = [];
    await using mail = await createApp({ fronds: [listening(heard)] });
    const event = { id: '1', title: 'Pnin', author: 'Nabokov' };

    await mail.deliver('postPublished', event);
    await wire(() => mail)(
      { address: 'mail', op: 'send' },
      { ...Invocation.empty, input: event },
    );

    expect(heard).toEqual(['Pnin', 'Pnin']);
    const said = warn.mock.calls
      .flat()
      .join(' ')
      .match(/postPublished → mail\.send — left out 'author'/g);
    expect(said).toHaveLength(1);
  });

  it('is still refused when a field it needs is missing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await using mail = await createApp({ fronds: [listening([])] });

    await expect(
      mail.deliver('postPublished', { id: '1', author: 'Nabokov' }),
    ).rejects.toThrow(/refused it/);
  });
});
