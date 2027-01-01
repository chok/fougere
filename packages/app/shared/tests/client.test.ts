/**
 * What every host sits on: what an operation is called, when two reads share a key, which reads a
 * command refreshes, how an answer reads as a page, and what a failure becomes.
 */
import { describe, it, expect, vi } from 'vitest';
import { CARD_FORMAT } from '@fougere/core/contract';
import { Card, date, entity, primary, text } from '@fougere/schema';
import { FieldLabel } from '../src/form/FieldLabel.js';
import { AppClient } from '../src/page/AppClient.js';
import { facadeOf } from '../src/page/facade.js';
import { FacadeOperation } from '../src/page/FacadeOperation.js';
import type { Fetcher } from '../src/page/Fetcher.js';
import { MountedReads } from '../src/page/MountedReads.js';
import { ResultPage } from '../src/page/ResultPage.js';

class Post extends entity({ id: primary(), title: text() }) {}
class Dated extends entity({ at: date() }) {}
class BlogPost extends entity({ id: primary(), title: text() }) {}

const posts = facadeOf(Post);

describe('the facade an entity names', () => {
  it('is its class name, the first letter alone in lower case', () => {
    expect(facadeOf(Post)).toEqual({ address: 'post' });
    expect(facadeOf(BlogPost)).toEqual({ address: 'blogPost' });
  });
});

describe('FacadeOperation', () => {
  it('names a call as address and verb', () => {
    expect(new FacadeOperation(posts, 'publish').call).toEqual({
      address: 'post',
      op: 'publish',
    });
  });

  it('gives one key to one operation and input, so two components share a read', () => {
    expect(new FacadeOperation(posts, 'list').key({ query: { page: '1' } })).toBe(
      new FacadeOperation(posts, 'list').key({ query: { page: '1' } }),
    );
  });

  it('separates two operations of one facade, and two inputs of one operation', () => {
    const list = new FacadeOperation(posts, 'list');

    expect(list.key()).not.toBe(new FacadeOperation(posts, 'drafts').key());
    expect(list.key({ query: { page: '1' } })).not.toBe(
      list.key({ query: { page: '2' } }),
    );
  });

  it('reads an absent input and an empty one as the same read', () => {
    const list = new FacadeOperation(posts, 'list');

    expect(list.key()).toBe(list.key({}));
  });
});

describe('MountedReads', () => {
  it('names the keys shown of an address, and only those', () => {
    const reads = new MountedReads();
    reads.add('post', { key: () => 'list' });
    reads.add('post', { key: () => 'drafts' });
    reads.add('author', { key: () => 'authors' });

    expect(reads.keysOf('post')).toEqual(['list', 'drafts']);
    expect(reads.keysOf('author')).toEqual(['authors']);
    expect(reads.keysOf('never-shown')).toEqual([]);
  });

  it('names what a read asks now, its input having changed since', () => {
    const reads = new MountedReads();
    let title = 'moss';
    reads.add('post', { key: () => title });
    title = 'oak';

    expect(reads.keysOf('post')).toEqual(['oak']);
  });

  it('names and refreshes every read on screen when no address is given', () => {
    const reads = new MountedReads();
    const [post, author] = [vi.fn(), vi.fn()];
    reads.add('post', { key: () => 'posts', refresh: post });
    reads.add('author', { key: () => 'authors', refresh: author });
    reads.refresh();

    expect(reads.keysOf()).toEqual(['posts', 'authors']);
    expect([post, author].map((refresh) => refresh.mock.calls.length)).toEqual([1, 1]);
  });

  it('keeps a key two components show until the last one is gone', () => {
    const reads = new MountedReads();
    const leave = reads.add('post', { key: () => 'list' });
    const leaveLast = reads.add('post', { key: () => 'list' });
    expect(reads.keysOf('post')).toEqual(['list']);

    leave();
    leave();
    expect(reads.keysOf('post')).toEqual(['list']);

    leaveLast();
    expect(reads.keysOf('post')).toEqual([]);
  });

  it('refreshes each component still showing the address, and no other', () => {
    const reads = new MountedReads();
    const [first, second, elsewhere] = [vi.fn(), vi.fn(), vi.fn()];
    const leave = reads.add('post', { key: () => 'list', refresh: first });
    reads.add('post', { key: () => 'list', refresh: second });
    reads.add('author', { key: () => 'authors', refresh: elsewhere });
    leave();
    reads.refresh('post');

    expect(
      [first, second, elsewhere].map((refresh) => refresh.mock.calls.length),
    ).toEqual([0, 1, 0]);
  });
});

describe('ResultPage', () => {
  it('takes the rows of a list, which says nothing of the rest', () => {
    expect({ ...new ResultPage([{ id: 'a' }]) }).toEqual({
      items: [{ id: 'a' }],
      total: undefined,
      hasMore: undefined,
      endCursor: undefined,
    });
  });

  it('takes the rows of a page, and what it knows of the rest', () => {
    expect(
      new ResultPage({ items: [{ id: 'a' }], total: 3, hasMore: true }),
    ).toMatchObject({ items: [{ id: 'a' }], total: 3, hasMore: true });
  });

  it('reads no row from null, so a page renders empty rather than throwing', () => {
    expect(new ResultPage(null).items).toEqual([]);
  });
});

describe('AppClient', () => {
  const call = { address: 'post', op: 'create' };
  const answering =
    (answer: unknown, bodies: unknown[] = []): Fetcher =>
    async <T>(_url: string, { body }: { body: unknown }) => {
      bodies.push(body);

      return answer as T;
    };

  it('completes a partial input to a whole call', async () => {
    const bodies: unknown[] = [];
    await new AppClient(
      answering({ jsonrpc: '2.0', id: 1, result: null }, bodies),
      '/whole',
    ).send(call, { input: { title: 'x' } });

    expect(bodies[0]).toMatchObject({
      method: 'post.create',
      params: { params: {}, query: {}, input: { title: 'x' } },
    });
  });

  it('hands back what the app refused, under the code it answered', async () => {
    const refusal = {
      jsonrpc: '2.0',
      id: 1,
      error: {
        code: -32000,
        message: 'title: too short',
        data: { code: 'VALIDATION_FAILED' },
      },
    };

    await expect(
      new AppClient(answering(refusal), '/refused').send(call),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });

  it('says unavailable when nothing answered, rather than borrowing a code nobody sent', async () => {
    const unreachable: Fetcher = async () => {
      throw new TypeError('Failed to fetch');
    };

    await expect(new AppClient(unreachable, '/down').send(call)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      message: 'Failed to fetch',
      address: 'post',
      operation: 'create',
    });
  });
});

describe('the card a page reads its answers by', () => {
  it('is asked again after a first call that found the app out of reach', async () => {
    const card = {
      'x-fougere-card': CARD_FORMAT,
      fronds: [
        {
          name: 'blog',
          entities: [],
          events: [],
          facades: [
            {
              name: 'post',
              ops: [
                {
                  name: 'find',
                  kind: 'query',
                  params: [],
                  output: Card.fromSchema(Dated, 'dated').descriptor,
                  cardinality: 'one',
                },
              ],
            },
          ],
        },
      ],
    };
    let isReachable = false;
    const fetcher: Fetcher = async <T>(_url: string, { body }: { body: unknown }) => {
      const { method, id } = body as { method: string; id: number };
      if (method === 'rpc.discover' && !isReachable)
        throw new TypeError('Failed to fetch');

      return {
        jsonrpc: '2.0',
        id,
        result: method === 'rpc.discover' ? card : { at: '2026-12-24T00:00:00.000Z' },
      } as T;
    };
    const find = () =>
      new AppClient(fetcher, '/again').send({ address: 'post', op: 'find' });

    expect(await find()).toEqual({ at: '2026-12-24T00:00:00.000Z' });
    isReachable = true;
    expect(await find()).toEqual({ at: new Date('2026-12-24T00:00:00.000Z') });
  });
});

describe('the label of a field', () => {
  it('is its name in words', () => {
    expect(
      ['deliverAt', 'sku', 'unit_price'].map((name) => FieldLabel.words(name)),
    ).toEqual(['Deliver at', 'Sku', 'Unit price']);
  });
});
