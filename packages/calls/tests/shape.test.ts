/** What the Shape tab says: which frond asks which, in one process as in two, and what moving one would cost. */
import { createServer } from 'node:http';
import { createContainer } from '@fougere/container';
import { afterEach, describe, expect, it } from 'vitest';
import { Call, ConflictError, createApp, DispatchEvent, frond, RouteAddress, type App } from '@fougere/core';
import { FrondCrossings } from '../src/shape/FrondCrossings.js';
import { Separation } from '../src/shape/Separation.js';
import { ShapeDrawing } from '../src/shape/ShapeDrawing.js';
import { calls } from '../src/index.js';

interface Invoices { charge(amount: number): Promise<string> }

class InvoiceHandler {
  async charge(amount: number): Promise<string> {
    if (amount > 100) throw new ConflictError('Above the limit.');

    return `charged ${amount}`;
  }
}

class OrderHandler {
  constructor(private invoices: Invoices) {}

  async place(amount: number): Promise<string> {
    await this.invoices.charge(1);

    return this.invoices.charge(amount);
  }

  async list(): Promise<string> { return 'none'; }
}

const number = { params: { amount: 'number' as const } };
const fronds = [
  frond('billing', { handlers: [{ ctor: InvoiceHandler, operations: { charge: number } }] }),
  frond('shop', { handlers: [{ ctor: OrderHandler, deps: [['Facade', 'InvoiceHandler']], operations: { place: number, list: { params: {} } } }] }),
];

let app: App | undefined;
afterEach(async () => { await app?.dispose(); app = undefined; });

async function counting() {
  app = await createApp({ fronds, createContainer });
  const crossings = new FrondCrossings(app);
  app.observe((event) => { if (event instanceof DispatchEvent) crossings.record(event); });
  const place = (amount: number) => app!.dispatch(new Call(new RouteAddress({ address: 'order', operation: 'place' }), { params: { amount: String(amount) } }));

  return { app, crossings, place };
}

describe('what crosses from one frond to another', () => {
  it('is counted in one process, a refusal apart', async () => {
    const { crossings, place } = await counting();
    await place(10);
    await expect(place(500)).rejects.toThrow('Above the limit.');

    expect(crossings.between()).toEqual([{ from: 'shop', to: 'billing', calls: 4, facts: 0, refused: 1 }]);
  });
});

describe('moving a frond', () => {
  it('costs each operation the calls it makes at the border, and gives the line that does it', async () => {
    const { app, crossings, place } = await counting();
    await place(10);
    await place(20);
    await app.dispatch(new Call(new RouteAddress({ address: 'order', operation: 'list' })));

    const report = new Separation(app, crossings, 'billing').report();

    expect(report.costs).toEqual([{ operation: 'order.place', runs: 2, perRun: 2 }]);
    expect(report.free).toBeGreaterThan(0);
    expect(report.obstacles).toEqual([]);
    expect(report.config).toContain("url: 'http://127.0.0.1:4101'");
    expect(report.command).toBe('fougere dev billing');
  });
});

describe('the drawing', () => {
  it('stands a frond to the right of the one that calls it, a cycle included', () => {
    const { boxes, lines } = new ShapeDrawing(['shop', 'billing', 'mail'], [{ from: 'shop', to: 'billing' }, { from: 'billing', to: 'shop' }, { from: 'shop', to: 'gone' }]);
    const [shop, billing] = boxes;

    expect(shop!.x).toBeLessThan(billing!.x);
    expect(lines).toHaveLength(2);
    for (const { path } of lines) expect(path).toMatch(/^M [\d.]+ [\d.]+ [QL]/);
  });
});

describe('the panel', () => {
  it('takes a free port when its own is taken, so two processes share a config', async () => {
    const taken = createServer().listen(0, '127.0.0.1');
    await new Promise((ready) => taken.once('listening', ready));
    const { port } = taken.address() as { port: number };
    let url = '';
    try {
      app = await createApp({ fronds, createContainer, extensions: [calls({ panel: { port, announce: (at) => { url = at; } } })] });

      expect(new URL(url).port).not.toBe(String(port));
      const shape = await (await fetch(`${url}/shape.json`)).json() as { fronds: { name: string }[]; links: object[] };
      expect(shape.fronds.map(({ name }) => name).sort()).toEqual(['billing', 'shop']);
      expect(shape.links).toEqual([expect.objectContaining({ from: 'shop', to: 'billing', calls: 0, isRemote: false })]);
    } finally {
      taken.close();
    }
  });
});
