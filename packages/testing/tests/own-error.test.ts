/**
 * An error an app writes by extending a kind, as each reader takes it: REST, GraphQL, OpenAPI, the
 * traces, and another process — none of which was told of it.
 */
import { describe, expect, it, vi } from 'vitest';
import '@fougere/adapter-graphql';
import {
  AppCard,
  ConflictError,
  createApp,
  createLocalRunner,
  createPeerRunner,
  FougereError,
  frond,
  ServiceUnavailableError,
  type App,
} from '@fougere/core';
import { openApiOf } from '@fougere/adapter-rest';
import { observability, type FinishedSpan } from '@fougere/observability';
import { answered } from './web.js';

class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}
class SeatFileMissingError extends FougereError {
  static override readonly code = 'SEAT_FILE_MISSING';
}
class ShowHandler {
  async book(): Promise<string> {
    throw new SoldOutError('No seat left for this show.', {
      details: { waitingList: 12 },
    });
  }

  async light(): Promise<string> {
    throw new ServiceUnavailableError('The lighting desk does not answer.');
  }

  async open(): Promise<string> {
    throw new SeatFileMissingError('/etc/seats.json does not exist.');
  }
}

const shows = () =>
  frond('hall', {
    handlers: [
      {
        ctor: ShowHandler,
        operations: {
          book: { params: {}, output: 'string', errors: [SoldOutError] },
          open: { params: {}, output: 'string' },
          light: { params: {}, output: 'string' },
        },
      },
    ],
  } as never);

async function boot(options: object = {}): Promise<{ app: App; spans: FinishedSpan[] }> {
  const spans: FinishedSpan[] = [];
  const app = await createApp({
    fronds: [shows()],
    protocols: { rest: {}, graphql: {} },
    extensions: [
      observability({
        onSpan: (span) => {
          spans.push(span);
        },
      }),
    ],
    ...options,
  } as never);

  return { app, spans };
}

describe('SOLD_OUT, which nothing here was told about', () => {
  it('is a 409 over REST, with its code, its message and its details', async () => {
    const { app } = await boot();
    await using _ = app;

    expect(await answered(app, 'POST', '/api/hall/shows/book')).toMatchObject({
      status: 409,
      body: {
        code: 'SOLD_OUT',
        kind: 'CONFLICT',
        message: 'No seat left for this show.',
        details: { waitingList: 12 },
      },
    });
  });

  it('keeps its code over GraphQL', async () => {
    const { app } = await boot();
    await using _ = app;
    const answer = await answered(app, 'POST', '/graphql', {
      body: { query: 'mutation { book }' },
    });

    expect(answer?.body).toMatchObject({
      errors: [
        { message: 'No seat left for this show.', extensions: { code: 'SOLD_OUT' } },
      ],
    });
  });

  it('is published at 409 by OpenAPI, and on the card', async () => {
    const { app } = await boot();
    await using _ = app;
    const document = openApiOf(app as never);

    expect(document.paths).toHaveProperty(
      ['/api/hall/shows/book', 'post', 'responses', '409', 'description'],
      expect.stringContaining('SOLD_OUT'),
    );
    expect(JSON.stringify(AppCard.write(app, undefined, 'process'))).toContain(
      '"errors":[{"code":"SOLD_OUT","kind":"CONFLICT"}]',
    );
  });

  it('is a refusal to the traces, where a failure is an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app, spans } = await boot();
    await using _ = app;
    const run = createLocalRunner(app);
    await run({ address: 'show', op: 'book' }, {} as never).catch(() => {});
    await run({ address: 'show', op: 'open' }, {} as never).catch(() => {});

    expect(
      spans.map(({ operation, outcome, error }) => [operation, outcome, error]),
    ).toEqual([
      ['book', 'refused', 'SOLD_OUT'],
      ['open', 'error', 'SEAT_FILE_MISSING'],
    ]);
    vi.restoreAllMocks();
  });

  it('is still a conflict once it crossed a process', async () => {
    const { app: there } = await boot();
    await using _there = there;
    const wire = createPeerRunner(there);
    const { app: here } = await boot({
      remotes: { hall: 'mem://hall' },
      remoteTransport: () => async (call: never, invocation: never) =>
        wire(call, invocation).catch(async (error: FougereError) => {
          throw (await import('@fougere/core')).ErrorParser.parse(
            JSON.parse(JSON.stringify(error)),
          );
        }),
    });
    await using _here = here;

    expect(
      await answered(here, 'POST', '/_fougere/call', {
        body: { jsonrpc: '2.0', id: 1, method: 'show.book', params: {} },
      }),
    ).toMatchObject({
      body: {
        error: {
          data: { code: 'SOLD_OUT', kind: 'CONFLICT', details: { waitingList: 12 } },
        },
      },
    });
    const thrown: unknown = await here.facadeFor('show')!.book!().catch(
      (error: unknown) => error,
    );
    expect(thrown).toBeInstanceOf(ConflictError);
  });
});

it('says nothing to a caller of an error meant for the developer', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { app } = await boot();
  await using _ = app;
  const answer = await answered(app, 'POST', '/api/hall/shows/open');

  expect(answer).toMatchObject({
    status: 500,
    body: { code: 'INTERNAL_ERROR', message: 'Internal error' },
  });
  expect(JSON.stringify(answer)).not.toContain('seats.json');
  expect(logged).toHaveBeenCalledOnce();
  expect(logged.mock.calls.flat().join(' ')).toContain('/etc/seats.json does not exist.');
  vi.restoreAllMocks();
});

it.each([
  ['book', 0, 'a refusal is an answer'],
  ['light', 1, 'an outage is for somebody to look at'],
])('leaves %s with %i line(s) in the log: %s', async (operation, lines) => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { app } = await boot();
  await using _ = app;
  const answer = await answered(app, 'POST', `/api/hall/shows/${operation}`);

  expect(JSON.stringify(answer)).not.toContain('Internal error');
  expect(logged).toHaveBeenCalledTimes(lines);
  vi.restoreAllMocks();
});
