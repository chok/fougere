/**
 * The four signals, and the one property that decides whether a metrics layer survives
 * production: series count must depend on the CODE, never on the traffic.
 */
import { scannedAppOptions } from '@fougere/compiler';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { join } from 'node:path';
import { createPeerRunner, createApp } from '@fougere/core';
import type { App } from '@fougere/core';
import { activeCalls, type SpanSink } from '../src/index.js';
import { Tracer } from '../src/tracing.js';
import { Metrics } from '../src/metrics/Metrics.js';
import { Resource } from '../src/otlp/Resource.js';
import { MetricDocument } from '../src/otlp/MetricDocument.js';
import { createStorageFactory } from './fixtures/data.js';

const fixturesDir = join(import.meta.dirname, 'fixtures');
type Facade = Record<string, (...args: unknown[]) => Promise<unknown>>;

let app: App;
let measured: Metrics;
/** What the middleware hands its spans to — emptied between tests, like `measured`. */
const takers: SpanSink[] = [];

beforeAll(async () => {
  app = await createApp({
    ...(await scannedAppOptions(fixturesDir)),
    storageFactory: createStorageFactory(),
  });
  app.use(new Tracer(takers).middleware);
}, 30_000);

afterEach(() => {
  takers.length = 0;
});
afterAll(async () => {
  await app?.dispose();
});

function collect(): void {
  measured = new Metrics(app);
  takers.push(measured.sink);
}

describe('rate, errors and duration come from one histogram', () => {
  it('counts calls and sums their time, per op', async () => {
    collect();
    const facade = app.resolve<Facade>('Facade<ProductHandler>');
    await facade.list!();
    await facade.list!();
    await facade.findById!('p1');

    const { series } = measured.snapshot();
    const list = series.find(
      ({ dimensions }) => dimensions.operation === 'list',
    )!.duration;
    expect(list.count).toBe(2);
    expect(list.sum).toBeGreaterThan(0);
    expect(list.buckets.reduce((a, b) => a + b, 0)).toBe(2);
    expect(
      series.find(({ dimensions }) => dimensions.operation === 'findById')!.duration
        .count,
    ).toBe(1);
  });

  it('separates a refusal into its own series, named by its code', async () => {
    collect();
    const facade = app.resolve<Facade>('Facade<ProductHandler>');
    await facade.list!();
    await expect(facade.reserve!()).rejects.toThrow();

    const { series } = measured.snapshot();
    expect(
      series.map(({ dimensions }) => [dimensions.operation, dimensions.error]),
    ).toEqual(
      expect.arrayContaining([
        ['list', undefined],
        ['reserve', 'CONFLICT'],
      ]),
    );
  });

  it('carries the frond — the unit that gets deployed', async () => {
    collect();
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    expect(measured.snapshot().series[0]!.dimensions.frond).toBe('catalog');
  });

  /**
   * The mistake a metrics layer cannot recover from. Dimensions are entity × operation ×
   * outcome, all declared in the code — so 50 calls make no more series than 3 do.
   */
  it('does not grow a series per call', async () => {
    collect();
    const facade = app.resolve<Facade>('Facade<ProductHandler>');
    for (let i = 0; i < 50; i++) await facade.list!();

    expect(measured.snapshot().series).toHaveLength(1);
  });
});

describe('saturation and topology', () => {
  it('counts nothing as active once every call has returned', async () => {
    collect();
    await app.resolve<Facade>('Facade<ProductHandler>').list!();
    expect(activeCalls()).toBe(0);
  });

  // Read from INSIDE the call: resolving a route is asynchronous whether or not it has any
  // work to do, so a reading taken outside answers before the span is open.
  it('sees a call in flight while it runs', async () => {
    collect();
    let underway = 0;

    app.use('product', async (_ctx, next) => {
      underway = activeCalls();

      return next();
    });

    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    expect(underway).toBe(1);
    expect(activeCalls()).toBe(0);
  });

  /**
   * The same reading, served on the wire — which is what a panel in a browser can reach.
   * It is declared HERE and not in core: an app that never installed this package refuses
   * the op by name, and that refusal is the whole degradation a reader needs.
   */
  it('answers rpc.topology once this package is wired, and not before', async () => {
    collect();
    measured.serveTopology(app);
    const run = createPeerRunner(app);
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const report = (await run(
      { address: 'rpc', op: 'topology' },
      { params: {}, query: {}, input: undefined, state: {} },
    )) as {
      fronds: { frond: string; placement: string }[];
      edges: unknown[];
      active: number;
      since: number;
    };
    expect(report.fronds).toEqual([
      { frond: 'catalog', placement: 'local', entities: 1, facades: 1 },
    ]);
    // One process, one frond: no edge exists to report, and saying zero is the answer.
    expect(report.edges).toEqual([]);
    expect(report.active).toBe(0);
    // A wire document: it must survive JSON as-is.
    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  });

  it('discovers the fronds rather than being told them', async () => {
    collect();
    expect(measured.snapshot().topology).toEqual([
      { frond: 'catalog', placement: 'local', entities: 1, facades: 1 },
    ]);
  });
});

const published = (service: string) =>
  (MetricDocument.fromSnapshot(new Resource(service), measured.snapshot()) as any)
    .resourceMetrics[0].scopeMetrics[0].metrics as Record<string, any>[];

describe('what leaves as OTLP', () => {
  it('publishes both metrics, with cumulative temporality and matching bucket counts', async () => {
    collect();
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const body = published('catalog');
    const metricsSent = body;
    // No edges here — one process, one frond — and the edge metrics are therefore absent
    // rather than empty. See the emptiness test below for why that matters.
    // `fougere.operation.statements` is absent for the same reason the edges are: this app
    // ran none, and a series with no point reads as "gone" rather than "zero".
    expect(metricsSent.map((m) => m.name)).toEqual([
      'fougere.operation.duration',
      'fougere.operation.self',
      'fougere.operations.active',
      'fougere.fronds',
      'fougere.frond.facades',
    ]);

    const histogram = metricsSent[0]!.histogram!;
    expect(histogram.aggregationTemporality).toBe(2);
    const point = histogram.dataPoints[0];
    // OTLP requires exactly one more bucket than there are bounds.
    expect(point.bucketCounts).toHaveLength(point.explicitBounds.length + 1);
    expect(point.attributes.map((a: { key: string }) => a.key)).toEqual(
      expect.arrayContaining([
        'fougere.frond',
        'fougere.address',
        'fougere.operation',
        'fougere.outcome',
      ]),
    );
  });

  /**
   * Measured against a real Prometheus: a metric carrying zero data points makes it
   * answer 500 and drop the ENTIRE payload — so one absent edge silently cost every
   * other metric in the same batch.
   */
  it('never publishes a metric with no data points', async () => {
    collect();
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    for (const metric of published('catalog')) {
      const points = (metric.histogram ?? metric.gauge ?? metric.sum).dataPoints;
      expect(points.length, `${metric.name} was published empty`).toBeGreaterThan(0);
    }
  });
});

describe('the names a caller invents', () => {
  it('are counted together once the kept series are many', () => {
    const counted = new Metrics();
    for (let n = 0; n < 2500; n += 1) {
      counted.sink({
        kind: 'operation',
        address: 'post',
        operation: `x${n}`,
        ms: 1,
        selfMs: 1,
        statements: 0,
      } as never);
    }
    const { series } = counted.snapshot();

    expect(series).toHaveLength(2001);
    expect(series.at(-1)).toMatchObject({
      dimensions: { operation: 'otel.metric.overflow' },
      duration: { count: 500 },
    });
  });
});
