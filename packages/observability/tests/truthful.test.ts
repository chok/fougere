/** The figures a person decides on, and an app that never pays for being watched. */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createApp,
  createAppRunner,
  createLocalRunner,
  frond,
  Invocation,
  type App,
  type CreateAppOptions,
  type Extension,
} from '@fougere/core';
import { serve } from '@fougere/transport-http';
import {
  flushTelemetry,
  observability,
  type FinishedSpan,
  type ObservabilityOptions,
} from '../src/index.js';
import { Tracer } from '../src/tracing.js';
import { Metrics } from '../src/metrics/Metrics.js';

const pass = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

class StockHandler {
  async count(): Promise<number> {
    await pass(40);

    return 1;
  }
}
class CartHandler {
  constructor(private stock: { count(): Promise<number> }) {}
  async pay(): Promise<number> {
    return this.stock.count();
  }
  async payTwice(): Promise<number[]> {
    return Promise.all([this.stock.count(), this.stock.count()]);
  }
  async close(): Promise<number> {
    return 1;
  }
}
const shop = () =>
  frond('shop', {
    handlers: [
      {
        ctor: CartHandler,
        deps: [['Facade', 'StockHandler']],
        operations: {
          pay: { params: {} },
          payTwice: { params: {} },
          close: { params: {} },
        },
      },
    ],
  });
const catalog = () =>
  frond('catalog', {
    handlers: [{ ctor: StockHandler, deps: [], operations: { count: { params: {} } } }],
  });
const to = () => ({ environment: { OTEL_EXPORTER_OTLP_ENDPOINT: url } });
const appWith = (
  options: ObservabilityOptions,
  rest: Partial<CreateAppOptions> = {},
  others: Extension[] = [],
) =>
  createApp({
    fronds: [shop(), catalog()],
    extensions: [...others, observability(options)],
    ...rest,
  });
const ask = (app: App, address: string, op: string) =>
  createAppRunner(app)({ address, op }, Invocation.empty);

let collector: Server;
let url: string;
let isAnswering: boolean;
let received: { path: string; body: any }[];
beforeEach(async () => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  received = [];
  isAnswering = true;
  collector = createServer((request, response) => {
    let text = '';
    request
      .on('data', (chunk) => {
        text += chunk;
      })
      .on('end', () => {
        received.push({ path: request.url!, body: JSON.parse(text) });
        if (isAnswering) response.end('{}');
      });
  });
  await new Promise<void>((resolve) => {
    collector.listen(0, '127.0.0.1', resolve);
  });
  url = `http://127.0.0.1:${(collector.address() as AddressInfo).port}`;
});
afterEach(() => {
  vi.restoreAllMocks();
  collector.closeAllConnections();
  collector.close();
});

const spansSent = () =>
  received
    .filter(({ path }) => path === '/v1/traces')
    .flatMap(
      ({ body }) => body.resourceSpans[0].scopeSpans[0].spans as { name: string }[],
    );

describe('the time an operation took itself', () => {
  it('leaves out what it waited for, two calls together being waited for once', async () => {
    const spans: FinishedSpan[] = [];
    await using app = await appWith({ onSpan: (span) => spans.push(span) });
    await ask(app, 'cart', 'pay');
    await ask(app, 'cart', 'payTwice');
    const [pay, twice] = ['pay', 'payTwice'].map(
      (name) => spans.find(({ operation }) => operation === name)!,
    );

    expect(pay!.ms).toBeGreaterThan(35);
    expect(pay!.selfMs).toBeLessThan(pay!.ms / 2);
    expect(twice!.selfMs).toBeLessThan(twice!.ms / 2);
    expect(
      spans
        .filter(({ operation }) => operation === 'count')
        .every(({ ms, selfMs }) => selfMs === ms),
    ).toBe(true);
  });
});

describe('a sampling budget', () => {
  it('sends nothing of what it drops, and still counts it', async () => {
    await using app = await appWith({ ...to(), sample: 0 });
    for (let nth = 0; nth < 5; nth++) await ask(app, 'cart', 'close');
    await flushTelemetry();
    const [duration] = received.findLast(({ path }) => path === '/v1/metrics')!.body
      .resourceMetrics[0].scopeMetrics[0].metrics;

    expect(spansSent()).toEqual([]);
    expect(duration.histogram.dataPoints[0].count).toBe('5');
  });

  it('keeps an operation that leaves the process, inside one it dropped', async () => {
    const spans: FinishedSpan[] = [];
    const tracer = new Tracer([(span) => spans.push(span)], {
      sample: 0,
      hopsOf: (address) => (address === 'far' ? 1 : 0),
    });
    const run = (address: string, inside: () => Promise<unknown>) =>
      tracer.middleware(
        { address, operation: 'x', kind: 'query', args: [], state: {} },
        inside,
      );
    await run('near', () => run('far', async () => {}));

    expect(spans.map(({ address, sampled }) => [address, sampled])).toEqual([
      ['far', true],
      ['near', false],
    ]);
  });
});

describe('an operation served to one audience', () => {
  it('is kept like any other when its work leaves the process', async () => {
    const spans: FinishedSpan[] = [];
    const surfaced = frond('shop', {
      handlers: [
        {
          ctor: CartHandler,
          surface: 'admin',
          deps: [['Facade', 'StockHandler']],
          operations: { pay: { params: {} } },
        },
      ],
      surfaces: { admin: ['cart'] },
    } as never);
    const card = {
      fronds: [
        {
          name: 'catalog',
          entities: [],
          events: [],
          facades: [
            { name: 'stock', ops: [{ name: 'count', kind: 'query', params: [] }] },
          ],
        },
      ],
    };
    await using app = await appWith(
      { sample: 0, onSpan: (span) => spans.push(span) },
      {
        fronds: [surfaced, catalog()],
        remotes: { catalog: 'http://far' },
        remoteTransport:
          () =>
          async ({ op }) =>
            op === 'discover' ? card : 1,
      },
    );
    await createLocalRunner(app, 'admin')(
      { address: 'cart', op: 'pay' },
      Invocation.empty,
    );

    expect(spans.find(({ operation }) => operation === 'pay')!.sampled).toBe(true);
  });
});

describe('a call from one process to another', () => {
  it('is told apart at each end, so a total leaves one out', async () => {
    const far = await createApp({
      fronds: [catalog()],
      name: 'catalog',
      extensions: [observability(to())],
    });
    const receiver = await serve(createLocalRunner(far));
    const near = await appWith(to(), {
      name: 'shop',
      remotes: { catalog: `http://127.0.0.1:${receiver.port}` },
    });
    await ask(near, 'cart', 'pay');
    await flushTelemetry();
    const counted = received
      .filter(({ path }) => path === '/v1/metrics')
      .flatMap(
        ({
          body: {
            resourceMetrics: [{ resource, scopeMetrics }],
          },
        }) =>
          scopeMetrics[0].metrics
            .find(({ name }: { name: string }) => name === 'fougere.operation.duration')
            .histogram.dataPoints.map(({ attributes }: any) => {
              const named = Object.fromEntries(
                attributes.map(({ key, value }: any) => [key, value.stringValue]),
              );

              return `${resource.attributes[0].value.stringValue} ${named['fougere.operation']} ${named['fougere.crossing']}`;
            }),
      );
    await near.dispose();
    await receiver.close();
    await far.dispose();

    expect(counted.toSorted()).toEqual([
      'catalog count received',
      'shop count sent',
      'shop pay undefined',
    ]);
  });
});

describe('an app that is watched', () => {
  it('is released though its collector never answers', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
      const abort = new AbortController();
      setTimeout(() => abort.abort(new Error('too slow')), 50);

      return abort.signal;
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = await appWith(to());
    await ask(app, 'cart', 'close');
    isAnswering = false;

    await expect(
      Promise.race([
        app.dispose().then(() => 'released'),
        pass(2_000).then(() => 'waiting'),
      ]),
    ).resolves.toBe('released');
  });

  it('is given the statements of its own operations, never those of another app beside it', async () => {
    const mine: FinishedSpan[] = [];
    const theirs: FinishedSpan[] = [];
    const [own, other] = [mine, theirs].map(
      (spans) => new Tracer([(span) => spans.push(span)], { spanPerStatement: true }),
    );
    await own!.middleware(
      { address: 'post', operation: 'list', kind: 'query', args: [], state: {} },
      async () => {
        for (const tracer of [own!, other!])
          tracer.statement({ subject: 'posts', verb: 'select', ms: 1, failed: false });
      },
    );

    expect(mine.map(({ kind }) => kind)).toEqual(['statement', 'operation']);
    expect(mine[1]!.statements).toBe(1);
    expect(theirs).toEqual([]);
  });

  it('shows a frond an extension brought as none of its own, and never as one that runs elsewhere', async () => {
    class PingHandler {
      async ping(): Promise<number> {
        return 1;
      }
    }
    const pinger: Extension = {
      name: 'pinger',
      fronds: [
        frond('pinger', {
          handlers: [
            { ctor: PingHandler, deps: [], operations: { ping: { params: {} } } },
          ],
        }),
      ],
    };
    await using app = await appWith({}, {}, [pinger]);
    await ask(app, 'ping', 'ping');
    const report =
      app.container.resolve<
        () => { fronds: ReturnType<Metrics['snapshot']>['topology'] }
      >('TopologyReport')();

    expect(
      report.fronds.map(({ frond: name, placement }) => `${name} ${placement}`),
    ).toEqual(['shop local', 'catalog local']);
  });
});
