/** Which call the code runs inside: what a line, a statement or another call is made for. */
import { describe, expect, it, vi } from 'vitest';
import {
  createApp,
  DispatchTransition,
  frond,
  Invocation,
  createLocalRunner,
  runningCall,
  type App,
  type Facade,
} from '../src/index.js';

interface Stock {
  reserve(): Promise<string>;
}

class StockHandler {
  async reserve(): Promise<string> {
    return runningCall.current()!.address.toString();
  }
}

class OrderHandler {
  constructor(private readonly stock: Facade<Stock>) {}

  async place(): Promise<string> {
    return `${await this.stock.reserve()} for ${runningCall.current()!.address}`;
  }
}

const shop = () =>
  createApp({
    fronds: [
      frond('stock', {
        handlers: [
          { ctor: StockHandler, deps: [], operations: { reserve: { params: {} } } },
        ],
      }),
      frond('shop', {
        handlers: [
          {
            ctor: OrderHandler,
            deps: [['Facade', 'StockHandler']],
            operations: { place: { params: {} } },
          },
        ],
      }),
    ],
  });
const place = (app: App) =>
  createLocalRunner(app)({ address: 'order', op: 'place' }, Invocation.empty);

describe('the call that runs', () => {
  it('is its own inside each, and the one that made it is told to who watches', async () => {
    await using app = await shop();
    const received: [string, string | undefined][] = [];
    app.observe((transition) => {
      if (transition instanceof DispatchTransition && transition.stage === 'received')
        received.push([
          transition.call.address.toString(),
          transition.parent?.address.toString(),
        ]);
    });

    expect(await place(app)).toBe('stock.reserve for order.place');
    expect(received).toEqual([
      ['order.place', undefined],
      ['stock.reserve', 'order.place'],
    ]);
    expect(runningCall.current()).toBeUndefined();
  });

  it('costs an app nobody watches nothing', async () => {
    await using app = await shop();
    const opened = vi.spyOn(runningCall, 'within');
    await place(app).catch(() => undefined);

    expect(opened).not.toHaveBeenCalled();
    opened.mockRestore();
  });
});
