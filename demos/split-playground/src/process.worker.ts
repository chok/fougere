import {
  createApp,
  createAppRunner,
  createLocalRunner,
  Invocation,
  Transports,
  type App,
} from '@fougere/core';
import { createHttpTransport } from '@fougere/transport-http/client';
import { receive } from '@fougere/transport-http/receive';
import { fronds } from './fronds.ts';
import { retryReads } from './platform/retryReads.ts';
import { registerClient } from './platform/transports/client.ts';
import { createMemoryStorage } from '@fougere/adapter-memory';

type Boot = {
  type: 'boot';
  fronds: (keyof typeof fronds)[];
  remotes: Record<string, string>;
  timeoutMs: number;
  platform: boolean;
  client: boolean;
};
type Leg = {
  resolve: (reply: { status: number; body: string }) => void;
  reject: (error: unknown) => void;
};

const legs = new Map<number, Leg>();
let nextLeg = 0;
let app: App;
let answer: (request: Request) => Promise<Response>;

function overPage(url: string, body: string, signal: AbortSignal | null) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const id = ++nextLeg;
    signal?.addEventListener('abort', () => {
      legs.delete(id);
      reject(signal.reason);
    });
    legs.set(id, {
      resolve: (reply) => {
        legs.delete(id);
        resolve(reply);
      },
      reject: (error) => {
        legs.delete(id);
        reject(error);
      },
    });
    postMessage({ type: 'send', id, url, body });
  });
}

function overNetwork(url: string, timeoutMs: number) {
  return createHttpTransport(url, {
    timeoutMs,
    fetch: async (target, init) => {
      const { status, body } = await overPage(
        target,
        init.body as string,
        init.signal ?? null,
      );

      return new Response(body, { status });
    },
  });
}

async function boot({ fronds: names, remotes, timeoutMs, platform, client }: Boot) {
  const started = performance.now();
  Transports.register('http', {
    open: (address) => overNetwork(address.href, timeoutMs),
  });
  if (client) registerClient(overPage, timeoutMs);
  app = await createApp({
    fronds: names.map((name) => fronds[name]),
    remotes,
    storageFactory: createMemoryStorage,
    extensions: platform ? [retryReads()] : [],
  });
  answer = receive(createLocalRunner(app), { allowUnsigned: true });
  postMessage({ type: 'booted', ms: performance.now() - started });
}

async function run(
  id: number,
  address = 'cart',
  op = 'checkout',
  params: Record<string, string> = {},
) {
  try {
    postMessage({
      type: 'answer',
      id,
      answer: await createAppRunner(app)({ address, op }, Invocation.from({ params })),
    });
  } catch (error) {
    const refused = error as {
      code?: string;
      message?: string;
      cause?: { message?: string };
    };
    postMessage({
      type: 'answer',
      id,
      refused: {
        code: refused.code ?? 'ERROR',
        message: refused.message ?? String(error),
        cause: refused.cause?.message,
      },
    });
  }
}

async function served(id: number, url: string, body: string) {
  const response = await answer(
    new Request(url, {
      method: 'POST',
      body,
      headers: { 'content-type': 'application/json' },
    }),
  );
  postMessage({
    type: 'reply',
    id,
    status: response.status,
    body: await response.text(),
  });
}

onmessage = ({ data }) => {
  if (data.type === 'boot')
    boot(data).catch((error) =>
      postMessage({ type: 'failed', error: String(error?.message ?? error) }),
    );
  if (data.type === 'call') void run(data.id, data.address, data.op, data.params);
  if (data.type === 'rpc') void served(data.id, data.url, data.body);
  if (data.type === 'reply') legs.get(data.id)?.resolve(data);
  if (data.type === 'refused')
    legs
      .get(data.id)
      ?.reject(new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } }));
};
