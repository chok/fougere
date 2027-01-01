/** `/admin`, as a browser asks it: a page that holds no data, and one operation that says who may enter. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { answer } from '@fougere/app/answer';
import { createMemorySource } from '@fougere/adapter-memory';
import {
  type BootError,
  createApp,
  createLocalRunner,
  Crud,
  crud,
  frond,
  Invocation,
} from '@fougere/core';
import { entity, number, primary } from '@fougere/schema';
import adminFrond, { Admin } from '../src/index.js';
import { shop } from './shop.js';

let running: Awaited<ReturnType<typeof shop>>;
beforeAll(async () => {
  running = await shop();
}, 30_000);
afterAll(() => running.app.dispose());
const get = (path: string) => answer(running.app, new Request(`http://localhost${path}`));

describe('the page', () => {
  it('is under the name the project gives its frond', async () => {
    const page = await get('/backoffice');

    expect(page!.headers.get('content-type')).toContain('text/html');
    expect(await page!.text()).toContain('src="/backoffice/assets/');
    expect(await get('/admin')).toBeUndefined();
  });

  it('serves the files of its build and no other', async () => {
    const [script] = /\/backoffice\/assets\/[^"]+\.js/.exec(
      await (await get('/backoffice'))!.text(),
    )!;

    const answered = (await get(script))!;
    expect(answered.headers.get('cache-control')).toContain('immutable');
    expect(await get('/backoffice/../package.json')).toBeUndefined();
    expect(await get('/backoffice/%2e%2e/package.json')).toBeUndefined();
    expect(await get('/backoffice/assets/nope.js')).toBeUndefined();
  });

  it('sends a file as it reads: Next drops the encoding a route states, and compresses again', async () => {
    const [script] = /\/backoffice\/assets\/[^"]+\.js/.exec(
      await (await get('/backoffice'))!.text(),
    )!;
    const answered = (await get(script))!;

    expect(answered.headers.has('content-encoding')).toBe(false);
    expect(await answered.text()).toMatch(/^[\x20-\x7e]{200}/);
  });
});

describe('who enters', () => {
  const open = (role: string) =>
    createLocalRunner(running.app)(
      { address: 'admin', op: 'open' },
      { ...Invocation.empty, state: { role } },
    );

  it('is told the title and the words of the project', async () => {
    expect(await open('staff')).toMatchObject({
      title: 'Fern & Co',
      resources: { ticket: { label: 'Requests' } },
    });
  });

  it('is refused in the words of the project', async () => {
    await expect(open('visitor')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'The shop staff only.',
    });
  });

  it('may call through the page, and who may not enter calls nothing there', async () => {
    const call = async (role: string, method: string) => {
      const request = new Request('http://localhost/backoffice/call', {
        method: 'POST',
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method,
          params: { params: {}, query: { limit: 1 }, state: {} },
        }),
      });

      return (await (await answer(running.app, request, {
        state: { role },
      }))!.json()) as {
        result?: { items: object[] };
        error?: { data: { code: string } };
      };
    };

    expect((await call('staff', 'ticket.list')).result!.items).toHaveLength(1);
    expect((await call('visitor', 'ticket.list')).error!.data.code).toBe('FORBIDDEN');
    expect((await call('visitor', 'rpc.discover')).error!.data.code).toBe('FORBIDDEN');
  });

  it('is said by the project, or the app does not start', async () => {
    await expect(
      createApp({ fronds: [adminFrond()], under: { '@fougere/admin': {} } }),
    ).rejects.toThrow(/Admin/);
    await expect(
      createApp({
        fronds: [adminFrond()],
        under: { backoffice: { extends: '@fougere/admin' } },
      }),
    ).rejects.toThrow(
      "'@fougere/admin' asks for a class of yours that extends Admin. Write it in fronds/backoffice/services/.",
    );
  });
});

describe('the words a project changes', () => {
  class Order extends entity({ id: primary(), total: number() }) {}
  class OrderHandler extends Crud<Order> {
    async refund(_id: string) {
      return true;
    }
  }
  const boot = (resources: Admin['resources'], remotes?: Record<string, string>) => {
    class ShopAdmin extends Admin {
      override resources = resources;

      check() {}
    }

    return createApp({
      fronds: [
        adminFrond(),
        frond('shop', {
          entities: [Order],
          handlers: [
            crud(OrderHandler, Order, {
              operations: { refund: { params: { id: [Order, 'id'] } } },
            }),
          ],
        }),
        frond('backoffice', { providers: [ShopAdmin] }),
      ],
      under: { backoffice: { extends: '@fougere/admin' } },
      storageFactory: createMemorySource().storageFactory,
      remotes,
      remoteTransport: () => () => Promise.reject(new Error('unreachable')),
    });
  };

  it('are names the app knows, or it does not start', async () => {
    const refused = (await boot({
      orders: { label: 'Sales' },
      order: {
        fields: { totl: { hidden: true } },
        operations: { refnd: { confirm: 'Sure?' } },
      },
    }).catch((error: BootError) => error)) as BootError;

    expect(refused.reasons.map(({ code, message }) => `${code} ${message}`)).toEqual([
      "admin-name-unknown 'orders' names no resource of this app. It has: order.",
      "admin-name-unknown 'order.totl' names no field of this app. It has: id, total.",
      expect.stringMatching(
        /^admin-name-unknown 'order\.refnd' names no operation of this app\. It has: .*refund/,
      ),
    ]);
  });

  it('may be about what another process serves', async () => {
    const app = await boot(
      {
        parcel: { label: 'Parcels' },
        order: { operations: { refund: { label: 'Pay back' } } },
      },
      { shipping: 'http://localhost:4999' },
    );

    await app.dispose();
  });
});
