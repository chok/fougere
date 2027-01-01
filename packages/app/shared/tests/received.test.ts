/**
 * What a page receives, read back through the schema the card carries.
 *
 * `date-time` means a `Date` on both sides, and the browser held the string: three pages of this
 * repo wrote `day(iso?: string)` and called `new Date(iso)` by hand, against the type their
 * composable handed them. A server-side caller has the schema by construction; a browser asks.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { created, entity, primary, text, Card } from '@fougere/schema';
import { AppClient } from '../src/page/AppClient.js';
import type { Fetcher } from '../src/page/Fetcher.js';

class Post extends entity({ id: primary(), title: text(), publishedAt: created() }) {}

const card = {
  fronds: [
    {
      name: 'blog',
      entities: [{ name: 'post', schema: Card.fromSchema(Post, 'post').descriptor }],
      facades: [
        {
          name: 'post',
          ops: [
            {
              name: 'list',
              kind: 'query',
              params: [],
              output: Card.fromSchema(Post, 'post').descriptor,
            },
            {
              name: 'findById',
              kind: 'query',
              params: [],
              output: Card.fromSchema(Post, 'post').descriptor,
            },
          ],
        },
      ],
      events: [],
    },
  ],
};

const row = { id: 'p1', title: 'Hello', publishedAt: '1970-01-01T00:00:00.000Z' };

function watching(answers: Record<string, unknown>): {
  fetcher: Fetcher;
  asked: string[];
} {
  const asked: string[] = [];

  return {
    asked,
    fetcher: async <T>(
      _url: string,
      options: { method: 'POST'; body: unknown },
    ): Promise<T> => {
      const call = options.body as { id: number; method: string };
      asked.push(call.method);

      return { jsonrpc: '2.0', id: call.id, result: answers[call.method] } as T;
    },
  };
}

describe('a page receives what its type promises', () => {
  // The cache lives per endpoint, so each case asks at one of its own.
  let nth = 0;
  beforeEach(() => {
    nth += 1;
  });

  it('reads a row back through the schema — the string becomes a Date', async () => {
    const { fetcher } = watching({ 'rpc.discover': card, 'post.findById': row });

    const post = (await new AppClient(fetcher, `/a${nth}`).send({
      address: 'post',
      op: 'findById',
    })) as { publishedAt: unknown };

    expect(post.publishedAt).toBeInstanceOf(Date);
    expect((post.publishedAt as Date).toISOString()).toBe('1970-01-01T00:00:00.000Z');
  });

  it('walks the rows of a page, and asks for the card once', async () => {
    const { fetcher, asked } = watching({
      'rpc.discover': card,
      'post.list': { items: [row, row], total: 2 },
    });
    const at = `/b${nth}`;

    const first = (await new AppClient(fetcher, at).send({
      address: 'post',
      op: 'list',
    })) as { items: { publishedAt: unknown }[] };
    await new AppClient(fetcher, at).send({ address: 'post', op: 'list' });

    expect(first.items.every((one) => one.publishedAt instanceof Date)).toBe(true);
    expect(asked.filter((method) => method === 'rpc.discover')).toHaveLength(1);
  });

  it('learns from a card that went past, so an app already asking pays for one discovery', async () => {
    const { fetcher, asked } = watching({ 'rpc.discover': card, 'post.findById': row });
    const at = `/c${nth}`;

    await new AppClient(fetcher, at).send({ address: 'rpc', op: 'discover' });
    const post = (await new AppClient(fetcher, at).send({
      address: 'post',
      op: 'findById',
    })) as { publishedAt: unknown };

    expect(post.publishedAt).toBeInstanceOf(Date);
    expect(asked).toEqual(['rpc.discover', 'post.findById']);
  });

  it('hands over what arrived when the app publishes no card', async () => {
    const { fetcher } = watching({
      'rpc.discover': { nope: true },
      'post.findById': row,
    });

    const post = (await new AppClient(fetcher, `/d${nth}`).send({
      address: 'post',
      op: 'findById',
    })) as { publishedAt: unknown };

    expect(post.publishedAt).toBe('1970-01-01T00:00:00.000Z');
  });

  it('asks for the card again when the app could not be reached the first time', async () => {
    const { fetcher, asked } = watching({ 'rpc.discover': card, 'post.findById': row });
    let isDown = true;
    const flaky: Fetcher = async <T>(
      url: string,
      options: { method: 'POST'; body: unknown },
    ) => {
      if (isDown && (options.body as { method: string }).method === 'rpc.discover')
        throw new TypeError('Failed to fetch');

      return fetcher<T>(url, options);
    };
    const read = () =>
      new AppClient(flaky, `/e${nth}`).send({
        address: 'post',
        op: 'findById',
      }) as Promise<{ publishedAt: unknown }>;

    expect((await read()).publishedAt).toBe('1970-01-01T00:00:00.000Z');
    isDown = false;
    expect((await read()).publishedAt).toBeInstanceOf(Date);
    await read();
    expect(asked.filter((method) => method === 'rpc.discover')).toHaveLength(1);
  });

  it('asks once an app that answers it publishes no card', async () => {
    const { fetcher, asked } = watching({
      'rpc.discover': { nope: true },
      'post.findById': row,
    });
    const read = () =>
      new AppClient(fetcher, `/f${nth}`).send({ address: 'post', op: 'findById' });
    await read();
    await read();

    expect(asked.filter((method) => method === 'rpc.discover')).toHaveLength(1);
  });
});
