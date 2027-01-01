/**
 * One bug, in a process another one calls over HTTP: written whole where it broke, named by the same id where it
 * passed, and in what the caller received.
 */
import {
  createApp,
  createLocalRunner,
  type Facade,
  frond,
  type App,
} from '@fougere/core';
import { serve, type RunningReceiver } from '@fougere/transport-http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { log } from '../src/index.js';

const answering = { params: {}, output: 'string' } as const;

class ProductHandler {
  async list(): Promise<string> {
    throw new TypeError('no such column: price');
  }
}
class CartHandler {
  constructor(private products: Facade<ProductHandler>) {}

  async checkout(): Promise<string> {
    return this.products.list();
  }
}

const catalog = () =>
  frond('catalog', {
    handlers: [{ ctor: ProductHandler, operations: { list: answering } }],
  } as never);
const shop = () =>
  frond('shop', {
    handlers: [
      {
        ctor: CartHandler,
        deps: [['Facade', 'ProductHandler']],
        operations: { checkout: answering },
      },
    ],
  } as never);

const opened: { app: App; receiver: RunningReceiver }[] = [];

async function served(app: App): Promise<string> {
  const receiver = await serve(createLocalRunner(app), {
    answer: (door, received) => app.answer(door, received),
  });
  opened.push({ app, receiver });

  return `http://127.0.0.1:${receiver.port}`;
}

afterEach(async () => {
  vi.restoreAllMocks();
  for (const { app, receiver } of opened.splice(0).reverse()) {
    await receiver.close();
    await app.dispose();
  }
});

describe('a failure in a process another one calls', () => {
  it.each([[[log()]], [[]]])(
    'is one id in both logs and in the answer, and one stack',
    async (extensions) => {
      const lines: { text: string; args: unknown[] }[] = [];
      vi.spyOn(console, 'info').mockImplementation(() => {});
      vi.spyOn(console, 'error').mockImplementation((...line: unknown[]) => {
        lines.push({
          text: line.filter((one) => typeof one === 'string').join(' '),
          args: line.filter((one) => one instanceof Error),
        });
      });
      const far = await served(await createApp({ fronds: [catalog()], extensions }));
      const near = await served(
        await createApp({
          fronds: [shop(), catalog()],
          remotes: { catalog: far },
          extensions,
        }),
      );

      const response = await fetch(`${near}/_fougere/call`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'cart.checkout',
          params: {},
        }),
      });
      const { error } = (await response.json()) as {
        error: { data: { message: string; trackingId: string } };
      };

      expect(error.data).toMatchObject({
        code: 'INTERNAL_ERROR',
        message: 'Internal error',
        trackingId: expect.stringMatching(/^[0-9a-f]{8}$/),
      });
      expect(lines.map((line) => line.text)).toEqual(
        lines.map(() => expect.stringContaining(`#${error.data.trackingId}`)),
      );
      expect(
        lines
          .flatMap((line) => line.args as Error[])
          .filter(({ stack }) => /\n\s+at /.test(stack ?? '')),
      ).toEqual([expect.objectContaining({ message: 'no such column: price' })]);
      expect(lines.length).toBeGreaterThanOrEqual(2);
      expect(JSON.stringify(error)).not.toContain('price');
    },
  );
});
