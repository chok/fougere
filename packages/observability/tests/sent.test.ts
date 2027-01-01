/** Where it is sent, by whom, and what a person reads when it is not. */
import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CARRIES_LINE,
  createApp,
  createAppRunner,
  frond,
  Invocation,
  LogThreshold,
  type CreateAppOptions,
  type Extension,
  type Logger,
} from '@fougere/core';
import { Collector } from '../src/export/Collector.js';
import { flushTelemetry, observability } from '../src/index.js';

class CartHandler {
  async pay(): Promise<number> {
    return 1;
  }
  async crash(): Promise<number> {
    throw new TypeError('rows is not iterable');
  }
}
/** Writes what a call did, as `@fougere/log` does. */
const lines = (): Extension => ({
  name: 'lines',
  up(app) {
    const logger = app.container.resolve<Logger>('Logger');
    app.use(async ({ address, handler, operation }, next) => {
      if (CARRIES_LINE.has(address)) return next();
      logger.info(`${handler}.${operation}`);
      try {
        return await next();
      } catch (error) {
        logger.error(`${handler}.${operation}`, error);
        throw error;
      }
    });
  },
});

let server: Server;
let url: string;
let status: number;
let received: { path: string; headers: IncomingHttpHeaders; body: any }[];
let written: string[];
beforeEach(async () => {
  received = [];
  written = [];
  status = 200;
  for (const method of ['info', 'warn', 'error'] as const)
    vi.spyOn(console, method).mockImplementation((...words) => {
      written.push(words.map(String).join(' '));
    });
  server = createServer((request, response) => {
    let text = '';
    request
      .on('data', (chunk) => {
        text += chunk;
      })
      .on('end', () => {
        received.push({
          path: request.url!,
          headers: request.headers,
          body: JSON.parse(text),
        });
        response.writeHead(status).end('{}');
      });
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  LogThreshold.level = 'info';
  server.closeAllConnections();
  server.close();
});

const start = (options: Partial<CreateAppOptions> = {}) =>
  createApp({
    name: 'shop',
    fronds: [
      frond('shop', {
        handlers: [
          {
            ctor: CartHandler,
            deps: [],
            operations: { pay: { params: {} }, crash: { params: {} } },
          },
        ],
      }),
    ],
    extensions: [observability()],
    ...options,
  });
const ask = (app: Awaited<ReturnType<typeof start>>, op: string) =>
  createAppRunner(app)({ address: 'cart', op }, Invocation.empty).catch(() => {});
const valuesOf = (attributes: { key: string; value: object }[]) =>
  Object.fromEntries(attributes.map(({ key, value }) => [key, Object.values(value)[0]]));
const linesSent = () =>
  received
    .filter(({ path }) => path === '/v1/logs')
    .flatMap(
      ({ body }) =>
        body.resourceLogs[0].scopeLogs[0].logRecords as {
          body: { stringValue: string };
          traceId?: string;
          attributes: [];
        }[],
    );
const settle = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 20);
  });

describe('where it is sent', () => {
  it('is what the environment names, with the key it gives, as the process is called', async () => {
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', `${url}/`);
    vi.stubEnv('OTEL_EXPORTER_OTLP_HEADERS', 'signoz-ingestion-key=a%3Db, tenant=fern');
    await using app = await start();
    await ask(app, 'pay');
    await flushTelemetry();
    const { path, headers, body } = received.find((one) => one.path === '/v1/traces')!;

    expect(path).toBe('/v1/traces');
    expect(headers).toMatchObject({ 'signoz-ingestion-key': 'a=b', tenant: 'fern' });
    expect(valuesOf(body.resourceSpans[0].resource.attributes)).toEqual({
      'service.name': 'shop',
      'service.instance.id': expect.any(String),
    });
    expect(written.join('\n')).toContain(
      `traces, metrics and logs are sent to ${url} as 'shop'.`,
    );
  });

  it('goes under another name when the environment gives one', async () => {
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', url);
    vi.stubEnv('OTEL_SERVICE_NAME', 'shop-eu');
    await using app = await start();
    await flushTelemetry();

    expect(app.name).toBe('shop');
    expect(
      valuesOf(received[0]!.body.resourceMetrics[0].resource.attributes),
    ).toMatchObject({ 'service.name': 'shop-eu' });
  });

  it('is nowhere without one, and the boot says so', async () => {
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', '');
    await using _app = await start();

    expect(written.join('\n')).toContain(
      'nothing is sent: OTEL_EXPORTER_OTLP_ENDPOINT names no collector.',
    );
  });
});

describe('a collector that does not take what it is sent', () => {
  const said: string[] = [];
  const logger: Pick<Logger, 'info' | 'warn'> = {
    info: (line) => {
      said.push(`info ${line}`);
    },
    warn: (line) => {
      said.push(`warn ${line}`);
    },
  };

  it('is told once when it is lost, and once when it is back', async () => {
    const collector = Collector.in({ OTEL_EXPORTER_OTLP_ENDPOINT: url }, logger)!;
    status = 401;
    await collector.send('traces', () => ({}));
    await collector.send('logs', () => ({}));
    status = 200;
    await collector.send('traces', () => ({}));

    expect(said.splice(0)).toEqual([
      `warn ${url} answered HTTP 401: traces, metrics and logs are lost until it does. Check OTEL_EXPORTER_OTLP_HEADERS.`,
      `info ${url} answers again.`,
    ]);
  });

  it('is named with the reason when nothing answers, and never throws', async () => {
    const collector = Collector.in(
      { OTEL_EXPORTER_OTLP_ENDPOINT: 'http://127.0.0.1:1' },
      logger,
    )!;

    await expect(collector.send('traces', () => ({}))).resolves.toBeUndefined();
    await expect(
      collector.send('traces', () => {
        throw new Error('unwritable');
      }),
    ).resolves.toBeUndefined();
    expect(said.splice(0)).toHaveLength(1);
  });
});

describe('what a call leaves behind', () => {
  it.each([
    ['what writes it first', () => [lines(), observability()]],
    ['this first', () => [observability(), lines()]],
  ])('ties each line to its trace, %s', async (_order, extensions) => {
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', url);
    await using app = await start({ extensions: extensions() });
    await ask(app, 'pay');
    await settle();
    await flushTelemetry();
    const sent = linesSent().filter(({ body }) =>
      body.stringValue.startsWith('CartHandler.pay'),
    );

    expect(sent).toHaveLength(1);
    expect(sent.every(({ traceId }) => traceId !== undefined)).toBe(true);
  });

  it('says where it broke, in the trace and in the line', async () => {
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', url);
    await using app = await start({ extensions: [lines(), observability()] });
    await ask(app, 'crash');
    await settle();
    await flushTelemetry();
    const span = received
      .filter(({ path }) => path === '/v1/traces')
      .flatMap(({ body }) => body.resourceSpans[0].scopeSpans[0].spans)[0];
    const exception = {
      'exception.type': 'TypeError',
      'exception.message': 'rows is not iterable',
      'exception.stacktrace': expect.stringContaining('sent.test.ts'),
    };

    expect(span.status).toEqual({ code: 2, message: 'rows is not iterable' });
    expect(valuesOf(span.events[0].attributes)).toEqual(exception);
    const line = linesSent().find(({ body }) =>
      body.stringValue.includes('rows is not'),
    )!;
    expect(line.body.stringValue).toMatch(
      /^CartHandler\.crash #[0-9a-f]{8} TypeError: rows is not iterable$/,
    );
    expect(valuesOf(line.attributes)).toMatchObject(exception);
  });

  it('leaves its `debug` lines at home, unless the process writes them', async () => {
    vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', url);
    vi.spyOn(console, 'debug').mockImplementation(() => {});
    for (const level of ['info', 'debug'] as const) {
      LogThreshold.level = level;
      received = [];
      await using app = await start();
      app.container.resolve<Logger>('Logger').debug('a detail');
      await settle();
      await flushTelemetry();

      expect(linesSent().some(({ body }) => body.stringValue === 'a detail')).toBe(
        level === 'debug',
      );
    }
  });
});
