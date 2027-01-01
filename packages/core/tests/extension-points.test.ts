/**
 * What answers each extension point in a booted app — read off what was installed, never guessed.
 */
import { describe, it, expect } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import { createApp, frond, Present, type Call, type Dispatcher } from '../src/index.js';
import { op } from './contract.js';

class Post extends entity({ id: primary(), title: text() }) {}

class Payment {}
class StripePayment extends Payment {}

class Audit implements Partial<Dispatcher> {
  constructor(private inner: Dispatcher) {}
  async dispatch(call: Call) {
    return this.inner.dispatch(call);
  }
}

class PostPresenter extends Present<Post> {
  async shout(rows: { title: string }[]) {
    return rows.map((row) => row.title.toUpperCase());
  }
}

class PostHandler {
  constructor(readonly payment: Payment) {}
  async list() {
    return [{ id: 'p1', title: 'fern' }];
  }
}

describe('app.extensionPoints()', () => {
  it('says what answers each point: a port, a wrapper around the calls, a presenter, a registry and the extensions', async () => {
    await using app = await createApp({
      storageFactory: () => ({}) as never,
      fronds: [
        frond('blog', {
          entities: [Post],
          providers: [
            Payment,
            StripePayment,
            { ctor: Audit, deps: ['Dispatcher'], implements: ['Dispatcher'] },
          ],
          presenters: [{ ctor: PostPresenter, extends: [Present, Post] }],
          handlers: [
            {
              ctor: PostHandler,
              deps: ['Payment'],
              operations: { list: op({ cardinality: 'many', output: Post }) },
            },
          ],
        }),
      ],
    });
    const points = app.extensionPoints();

    expect(points).toContainEqual({
      point: 'Payment',
      by: 'type',
      frond: 'blog',
      answers: ['StripePayment'],
    });
    expect(points).toContainEqual({
      point: 'Dispatcher',
      by: 'type',
      frond: 'blog',
      answers: ['Audit', 'the rest of the call'],
    });
    expect(points).toContainEqual({
      point: 'Present<Post>',
      by: 'type',
      frond: 'blog',
      answers: ['PostPresenter'],
    });
    expect(points).toContainEqual(
      expect.objectContaining({
        point: 'marker',
        by: 'name',
        answers: expect.arrayContaining(['Create', 'Event', 'State']),
      }),
    );
    expect(points).toContainEqual({
      point: 'extension',
      by: 'name',
      answers: ['schema', 'values', 'seeds'],
    });
  });
});
