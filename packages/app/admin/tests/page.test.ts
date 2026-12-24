/** `/admin`, as a browser asks it: a page that holds no data, and one operation that says who may enter. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { answer } from '@fougere/app/answer';
import { createApp, createLocalRunner, Invocation } from '@fougere/core';
import adminFrond from '../src/index.js';
import { shop } from './shop.js';

let running: Awaited<ReturnType<typeof shop>>;
beforeAll(async () => { running = await shop(); }, 30_000);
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
    const [script] = /\/backoffice\/assets\/[^"]+\.js/.exec(await (await get('/backoffice'))!.text())!;

    const answered = (await get(script))!;
    expect(answered.headers.get('cache-control')).toContain('immutable');
    expect(await get('/backoffice/../package.json')).toBeUndefined();
    expect(await get('/backoffice/%2e%2e/package.json')).toBeUndefined();
    expect(await get('/backoffice/assets/nope.js')).toBeUndefined();
  });

  it('sends a file as it reads: Next drops the encoding a route states, and compresses again', async () => {
    const [script] = /\/backoffice\/assets\/[^"]+\.js/.exec(await (await get('/backoffice'))!.text())!;
    const answered = (await get(script))!;

    expect(answered.headers.has('content-encoding')).toBe(false);
    expect(await answered.text()).toMatch(/^[\x20-\x7e]{200}/);
  });
});

describe('who enters', () => {
  const open = (role: string) => createLocalRunner(running.app)({ address: 'admin', op: 'open' }, { ...Invocation.empty, state: { role } });

  it('is told the title and the words of the project', async () => {
    expect(await open('staff')).toMatchObject({ title: 'Fern & Co', resources: { ticket: { label: 'Requests' } } });
  });

  it('is refused in the words of the project', async () => {
    await expect(open('visitor')).rejects.toMatchObject({ code: 'FORBIDDEN', message: 'The shop staff only.' });
  });

  it('may call through the page, and who may not enter calls nothing there', async () => {
    const call = async (role: string, method: string) => {
      const request = new Request('http://localhost/backoffice/call', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: { params: {}, query: { limit: 1 }, state: {} } }) });

      return await (await answer(running.app, request, { state: { role } }))!.json() as { result?: { items: object[] }; error?: { data: { code: string } } };
    };

    expect((await call('staff', 'ticket.list')).result!.items).toHaveLength(1);
    expect((await call('visitor', 'ticket.list')).error!.data.code).toBe('FORBIDDEN');
    expect((await call('visitor', 'rpc.discover')).error!.data.code).toBe('FORBIDDEN');
  });

  it('is said by the project, or the app does not start', async () => {
    await expect(createApp({ fronds: [adminFrond()], under: { '@fougere/admin': {} } })).rejects.toThrow(/Admin/);
  });
});
