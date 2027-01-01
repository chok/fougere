/** A process that does not answer delays neither the one that announces nor those who listen here. */
import { entity, primary, text } from '@fougere/schema';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createApp,
  createLocalRunner,
  type Emit,
  Event,
  frond,
  Invocation,
  type Transport,
} from '../src/index.js';

class PostPublished extends entity({ id: primary(), title: text() }) {}

class PostHandler {
  constructor(private published: Emit<PostPublished>) {}

  async publish(): Promise<string> {
    await this.published({ title: 'Pnin' });

    return 'published';
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

async function boot(asked: Transport) {
  const heard: string[] = [];
  class IndexHandler {
    async reindex(post: PostPublished): Promise<void> {
      heard.push(post.title);
    }
  }
  const app = await createApp({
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
      frond('index', {
        handlers: [
          {
            ctor: IndexHandler,
            operations: { reindex: { params: { post: Event(PostPublished) } } },
          },
        ],
      } as never),
    ],
    remotes: { mail: 'mem://mail' },
    remoteTransport: () => asked,
  });

  return {
    heard,
    publish: () =>
      createLocalRunner(app)({ address: 'post', op: 'publish' }, Invocation.empty),
  };
}

describe('announcing while a process does not answer', () => {
  it('returns and serves the listeners here without waiting for it, asking it once at a time', async () => {
    const unanswered = vi.fn(() => new Promise<never>(() => {}));
    const { heard, publish } = await boot(unanswered);

    expect(await publish()).toBe('published');
    await publish();
    expect(heard).toEqual(['Pnin', 'Pnin']);
    expect(unanswered).toHaveBeenCalledOnce();
  });

  it('says what did not reach it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { publish } = await boot(async () => {
      throw new Error('refused');
    });
    await publish();

    await vi.waitFor(() => {
      expect(warn.mock.calls.flat().join(' ')).toContain(
        'mail did not answer, so its subscribers did not receive the event',
      );
    });
  });
});
