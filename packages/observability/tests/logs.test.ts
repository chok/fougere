/**
 * The third signal, and the property that makes it one: a line written inside a call
 * leaves with that call's trace id. Without it, exporting logs only moves them.
 */
import { scannedAppOptions } from '@fougere/compiler';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { join } from 'node:path';
import { LineBuffer, createApp, Logger, LogThreshold } from '@fougere/core';
import type { App, LogRecord } from '@fougere/core';
import type { FinishedSpan, SpanSink } from '../src/index.js';
import { Collector } from '../src/export/Collector.js';
import { LogExporter } from '../src/logs/LogExporter.js';
import { Resource } from '../src/otlp/Resource.js';
import { Step } from '../src/trace/Step.js';
import { Tracer } from '../src/tracing.js';
import { createStorageFactory } from './fixtures/data.js';

const fixturesDir = join(import.meta.dirname, 'fixtures');
type Facade = Record<string, (...args: unknown[]) => Promise<unknown>>;

let app: App;
const undo: (() => void)[] = [];
/** What the middleware hands its spans to — emptied between tests. */
const takers: SpanSink[] = [];

beforeAll(async () => {
  app = await createApp({
    ...(await scannedAppOptions(fixturesDir)),
    storageFactory: createStorageFactory(),
  });
  app.use(new Tracer(takers).middleware);
}, 30_000);

afterEach(() => {
  while (undo.length) undo.pop()!();
  takers.length = 0;
  vi.restoreAllMocks();
  LogThreshold.level = 'info';
});
afterAll(async () => {
  await app?.dispose();
});

/**
 * A logger and everything it writes, in order — through `LineBuffer`, which is the same thing
 * the boot holds its own lines in. A logger built with none announces nothing and keeps
 * nothing, which is why each test names its own.
 */
function watched(name: string): { log: Logger; seen: LogRecord[] } {
  const seen: LogRecord[] = [];
  const carry = new LineBuffer();
  undo.push(carry.to((line) => seen.push(line)));

  return { log: new Logger(name, { lineBuffer: carry }), seen };
}

describe('the logger has a facade', () => {
  it('hands out a structured record, not a formatted line', () => {
    const { log, seen } = watched('boot:app');
    vi.spyOn(console, 'info').mockImplementation(() => {});

    log.info('scanned %s fronds', 3);

    expect(seen).toHaveLength(1);
    // A scalar travels wrapped: `LogLine.args` states `json()`, and a `json()` is an object.
    expect(seen[0]).toMatchObject({
      level: 'info',
      name: 'boot:app',
      message: 'scanned %s fronds',
      args: [{ value: 3 }],
    });
    expect(seen[0]!.at).toBeGreaterThan(0);
  });

  it('forwards a line the level keeps off the console', () => {
    const { log, seen } = watched('app');
    LogThreshold.level = 'warn';
    const quiet = vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    log.info('quiet');
    log.warn('loud');

    expect(seen.map((r) => r.level)).toEqual(['info', 'warn']);
    expect(quiet).not.toHaveBeenCalled();
  });

  it('keeps writing to the console — forwarding is an addition', () => {
    const { log } = watched('app');
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    log.warn('still printed');

    expect(spy).toHaveBeenCalledOnce();
  });

  it('sends each level to its own console method', () => {
    const methods = (['debug', 'info', 'warn', 'error'] as const).map(
      (m) => [m, vi.spyOn(console, m).mockImplementation(() => {})] as const,
    );
    LogThreshold.level = 'debug';

    const log = new Logger('app');
    log.debug('d');
    log.info('i');
    log.warn('w');
    log.error('e');

    for (const [name, spy] of methods) expect(spy, name).toHaveBeenCalledOnce();
  });

  it('survives a destination that throws', () => {
    const carry = new LineBuffer();
    undo.push(
      carry.to(() => {
        throw new Error('broken exporter');
      }),
    );
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});

    expect(() => new Logger('app', { lineBuffer: carry }).info('fine')).not.toThrow();
    expect(spy).toHaveBeenCalledOnce();
  });
});

describe('a line carries the call it was written inside', () => {
  it('stamps the trace of the operation running around it', async () => {
    const spans: FinishedSpan[] = [];
    takers.push((span) => spans.push(span));

    const exporter = new LogExporter(
      new Collector('http://collector', {}, new Logger('observability')),
      new Resource('catalog'),
    );
    const sent: { traceId?: string }[] = [];
    const carry = new LineBuffer();
    undo.push(
      carry.to((line) => {
        exporter.sink(line);
      }),
    );
    vi.spyOn(console, 'info').mockImplementation(() => {});

    // A handler logging in the middle of its own operation. `app.use` cannot be undone,
    // so the middleware is installed once and gated — it must not leak into other tests.
    const log = new Logger('handler', { lineBuffer: carry });
    let watching = true;
    undo.push(() => {
      watching = false;
    });
    app.use('product', async (_ctx, next) => {
      if (watching) {
        log.info('about to list');
        sent.push({ traceId: Step.current?.traceId });
      }

      return next();
    });

    await app.resolve<Facade>('Facade<ProductHandler>').list!();

    expect(spans).toHaveLength(1);
    expect(sent[0]!.traceId).toBe(spans[0]!.traceId);
  });

  it('leaves a boot line with no trace rather than a forged one', () => {
    const exporter = new LogExporter(
      new Collector('http://collector', {}, new Logger('observability')),
      new Resource('catalog'),
    );
    const kept: { traceId: string | undefined }[] = [];
    const carry = new LineBuffer();
    undo.push(
      carry.to((line) => {
        exporter.sink(line);
        kept.push({ traceId: Step.current?.traceId });
      }),
    );
    vi.spyOn(console, 'info').mockImplementation(() => {});

    new Logger('boot', { lineBuffer: carry }).info('booting');

    expect(kept[0]!.traceId).toBeUndefined();
  });
});
