/**
 * What runs UNDER an operation, and the subtraction it makes possible.
 *
 * A statement is not dispatched, so nothing wraps a middleware around it: it reaches the step
 * in flight through the async context the tracer already opened, which is the whole join. What
 * it buys is the one figure a duration cannot give — whether an op is slow or merely waiting.
 */
import { scannedAppOptions } from '@fougere/compiler';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { join } from 'node:path';
import { createApp } from '@fougere/core';
import type { App } from '@fougere/core';
import type { FinishedSpan, SpanSink } from '../src/index.js';
import { Tracer } from '../src/tracing.js';
import { Metrics } from '../src/metrics/Metrics.js';
import { createStorageFactory } from './fixtures/data.js';

const fixturesDir = join(import.meta.dirname, 'fixtures');
type Facade = Record<string, (...args: unknown[]) => Promise<unknown>>;

let app: App;
let tracer: Tracer;
const takers: SpanSink[] = [];
let spans: FinishedSpan[] = [];

/** How long the next call reports each of its statements. Emptied between tests. */
let running: number[] = [];
/** A statement as an engine runs one: its time passes before it is told. */
async function ran(on: Tracer, ms: number): Promise<void> {
  const start = performance.now();
  await new Promise((wake) => setTimeout(wake, ms));
  on.statement({
    subject: 'product',
    verb: 'select',
    ms: performance.now() - start,
    failed: false,
  });
}

/** Long enough that a statement of 5 ms is a fraction of the op, whatever the machine. */
const SLOW = 30;

beforeAll(async () => {
  app = await createApp({
    ...(await scannedAppOptions(fixturesDir)),
    storageFactory: createStorageFactory(),
  });
  tracer = new Tracer(takers, { spanPerStatement: true });
  app.use(tracer.middleware);
  // Installed AFTER the tracer, so it runs INSIDE the span — where a Kysely sink runs.
  app.use(async (_ctx, next) => {
    await new Promise((wake) => setTimeout(wake, SLOW));
    for (const ms of running) await ran(tracer, ms);

    return next();
  });
}, 30_000);

afterEach(() => {
  takers.length = 0;
  running = [];
});
afterAll(async () => {
  await app?.dispose();
});

function collect(): void {
  spans = [];
  takers.push((span) => spans.push(span));
}

const operations = () => spans.filter((span) => span.kind === 'operation');
const statements = () => spans.filter((span) => span.kind === 'statement');

describe('a statement belongs to the step it ran under', () => {
  it('is a child of the operation, in the same trace', async () => {
    collect();
    running = [5];
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const [op] = operations();
    const [statement] = statements();
    expect(statement!.parentId).toBe(op!.spanId);
    expect(statement!.traceId).toBe(op!.traceId);
    expect(statement!.frond).toBe(op!.frond);
    // The label a viewer draws: the table it touched, and what it did to it.
    expect(`${statement!.address}.${statement!.operation}`).toBe('product.select');
  });

  it('never begins before the operation that issued it', async () => {
    collect();
    running = [5];
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const [op] = operations();
    const [statement] = statements();
    // Two clocks: the op takes `Date.now()` at its start, a statement subtracts microseconds
    // from a `Date.now()` taken at its end. A millisecond of rounding drew six queries to the
    // LEFT of their parent in a real viewer.
    expect(statement!.startedAt).toBeGreaterThanOrEqual(op!.startedAt);
  });

  it('opens nothing when no operation is in flight', () => {
    collect();
    tracer.statement({ subject: 'product', verb: 'select', ms: 5, failed: false });

    // A migration and a seed both run here. Giving them a trace of their own would put one
    // root span in the viewer per row planted.
    expect(spans).toEqual([]);
  });
});

describe('what a statement took is taken out of the step that waited for it', () => {
  it('deducts the time and counts the statements', async () => {
    collect();
    running = [5, 5];
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const [op] = operations();
    expect(op!.statements).toBe(2);
    // The op really waited — and NOT `>= SLOW`, which is a guarantee no platform gives: the
    // timer is armed on one clock and the span measured on `performance.now()`, so a sleep of
    // 30 ms is reported as 29.94 often enough to fail a run. CI, 2026-09-13.
    expect(op!.ms).toBeGreaterThan(SLOW * 0.9);
    // The subject: what the two statements took comes OUT of the step that waited for them.
    expect(op!.ms - op!.selfMs).toBeCloseTo(
      statements().reduce((sum, { ms }) => sum + ms, 0),
      1,
    );
  });

  it('waits once for what ran together', async () => {
    const taken: FinishedSpan[] = [];
    const together = new Tracer([(span) => taken.push(span)]);
    await together.middleware(
      { address: 'product', operation: 'list', kind: 'query', args: [], state: {} },
      async () => {
        await Promise.all([
          ran(together, SLOW),
          ran(together, SLOW),
          ran(together, SLOW),
        ]);
        const until = performance.now() + SLOW;
        while (performance.now() < until);
      },
    );

    expect(taken[0]!.statements).toBe(3);
    expect(taken[0]!.selfMs).toBeGreaterThan(SLOW * 0.9);
    expect(taken[0]!.selfMs).toBeLessThan(taken[0]!.ms - SLOW * 0.9);
  });

  it('leaves a statement its whole time — it delegates to nothing observed', async () => {
    collect();
    running = [5];
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const [statement] = statements();
    expect(statement!.selfMs).toBe(statement!.ms);
    expect(statement!.statements).toBe(0);
  });
});

/**
 * The default, and the split it draws: the COUNT detects and runs always, the DETAIL
 * explains and is turned on over the op the count named. What decides is not the CPU — a
 * statement span is 658 ns against a 14 µs query — but the volume: a backend charges per
 * span, and a page of forty rows exports forty of them.
 */
describe('a statement is charged upward without a span of its own', () => {
  const kept: FinishedSpan[] = [];
  const quiet = new Tracer([(span) => kept.push(span)]);
  const call = (each: number[]) =>
    quiet.middleware(
      { address: 'product', operation: 'list', kind: 'query', args: [], state: {} },
      async () => {
        await new Promise((wake) => setTimeout(wake, SLOW));
        for (const ms of each) await ran(quiet, ms);

        return 'answered';
      },
    );

  it('reports the same self time and the same count, and exports one span', async () => {
    kept.length = 0;
    await call([5, 5, 5]);

    expect(kept).toHaveLength(1);
    expect(kept[0]!.kind).toBe('operation');
    expect(kept[0]!.statements).toBe(3);
    expect(kept[0]!.ms - kept[0]!.selfMs).toBeGreaterThan(14);
    expect(kept[0]!.selfMs).toBeGreaterThan(SLOW * 0.9);
  });
});

describe('the one reader that has to choose', () => {
  it('counts operations and never the statements under them', async () => {
    collect();
    const measured = new Metrics(app);
    takers.push(measured.sink);
    running = [5, 5, 5];
    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    const { series } = measured.snapshot();
    // `product.select` is not an operation this process answers: published as one, it would
    // appear in the topology, in the saturation figure and in every rate built on them.
    expect(
      series.map((row) => `${row.dimensions.address}.${row.dimensions.operation}`),
    ).toEqual(['product.list']);
    expect(series[0]!.duration.count).toBe(1);
    expect(series[0]!.statements).toBe(3);
  });
});
