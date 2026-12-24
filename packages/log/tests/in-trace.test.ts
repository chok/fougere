/** The lines of a call and its trace, in the order a `platform:` lists the two that write them. */
import { afterEach, expect, it, vi } from 'vitest';
import { createContainer } from '@fougere/container';
import { createApp, createLocalRunner, frond, Invocation } from '@fougere/core';
import { flushTelemetry, observability } from '@fougere/observability';
import { log } from '../src/index.js';

class CartHandler { async pay(): Promise<number> { return 1; } }

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each([['log first', () => [log(), observability()]], ['observability first', () => [observability(), log()]]])('are tied together, %s', async (_order, extensions) => {
  vi.stubEnv('OTEL_EXPORTER_OTLP_ENDPOINT', 'http://collector');
  vi.spyOn(console, 'info').mockImplementation(() => {});
  const sent: any[] = [];
  vi.stubGlobal('fetch', async (url: string, { body }: { body: string }) => {
    if (url.endsWith('/logs')) sent.push(...JSON.parse(body).resourceLogs[0].scopeLogs[0].logRecords);

    return new Response('{}');
  });
  await using app = await createApp({
    fronds: [frond('shop', { handlers: [{ ctor: CartHandler, deps: [], operations: { pay: { params: {} } } }] })],
    createContainer,
    extensions: extensions(),
  });
  await createLocalRunner(app)({ address: 'cart', op: 'pay' }, Invocation.empty);
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  await flushTelemetry();
  const lines = sent.filter(({ body }) => body.stringValue.startsWith('CartHandler.pay'));

  expect(lines).toHaveLength(2);
  expect(new Set(lines.map(({ traceId }) => traceId)).size).toBe(1);
  expect(lines[0].traceId).toMatch(/^[0-9a-f]{32}$/);
});
