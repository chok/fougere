/**
 * One frond, three ways to reach it — in memory, over HTTP, over a raw socket.
 *
 * Nothing in `fronds/**` knows any of this exists. The handler is a class, the
 * entity is a declaration, and the protocol is decided here, at the edge, by
 * the consumer. Run it and read the table: the same call gives the same value
 * and the same typed failure down all three paths.
 */
import { createApp, createLocalRunner, FougereError } from '@fougere/core';
import { appOptionsOf } from '@fougere/defaults';
import { Project, ProjectFile } from '@fougere/core/node';
import type { InvocationContext, Transport } from '@fougere/core';
import { serve, createHttpTransport } from '@fougere/transport-http';
import { createMemoryStorage } from '@fougere/adapter-memory';
import { createSocketTransport, serveSocket } from './socket-transport.js';

const inv = (over: Partial<InvocationContext> = {}): InvocationContext => ({
  params: {},
  query: {},
  input: undefined,
  state: {},
  ...over,
});

/** Run a call and keep whatever came out — a value or a typed failure. */
async function outcomeOf(run: () => Promise<unknown>): Promise<string> {
  try {
    return render(await run());
  } catch (err) {
    if (err instanceof FougereError) return `\x1b[31m${err.code}\x1b[0m ${err.message}`;
    throw err;
  }
}

function render(value: unknown): string {
  if (Array.isArray(value))
    return `${value.length} rows · ${value.map((r) => (r as { station: string }).station).join(', ')}`;
  if (value && typeof value === 'object') {
    const row = value as { station?: string; celsius?: number };

    return row.station ? `${row.station} ${row.celsius}°C` : JSON.stringify(value);
  }

  return String(value);
}

async function main() {
  const { createJiti } = await import('jiti');
  const jiti = createJiti(import.meta.url, {
    interopDefault: false,
    // `@fronds/<name>` is how a frond names its neighbour; the loader has to know it.
    alias: await new Project(import.meta.dirname).aliases(),
  });
  ProjectFile.loader = (path) => jiti.import(path) as Promise<Record<string, unknown>>;

  const app = await createApp({
    ...(await appOptionsOf(import.meta.dirname)),
    storageFactory: createMemoryStorage,
  });

  // Seed through the façade, so the validator sees the same rows a client would send.
  const local = createLocalRunner(app);
  for (const row of [
    { station: 'north-ridge', celsius: -4.5 },
    { station: 'harbour', celsius: 12.1 },
  ]) {
    await local({ address: 'reading', op: 'create' }, inv({ input: row }));
  }

  // Three receivers over the SAME runner. One frond, three facades on the wire.
  const http = await serve(local, { port: 0 });
  const socket = await serveSocket(local);

  const paths: [string, Transport][] = [
    ['in-process', local],
    [`http     :${http.port}`, createHttpTransport(`http://127.0.0.1:${http.port}`)],
    [`tcp      :${socket.port}`, createSocketTransport(socket.port)],
  ];

  const calls: [string, string, InvocationContext][] = [
    ['list()', 'list', inv()],
    ['create({ station: "" })', 'create', inv({ input: { station: '', celsius: 3 } })],
    [
      'create({ celsius: 200 })',
      'create',
      inv({ input: { station: 'dune', celsius: 200 } }),
    ],
    ['sendCalibration()', 'sendCalibration', inv()],
  ];

  console.log(
    '\n  \x1b[32m🌿 fougere\x1b[0m  multi-transport — one frond, three protocols\n',
  );
  for (const [label, op, invocation] of calls) {
    console.log(`  \x1b[1m${label}\x1b[0m`);
    for (const [name, transport] of paths) {
      const out = await outcomeOf(() =>
        transport({ address: 'reading', op }, invocation),
      );
      console.log(`    \x1b[2m${name.padEnd(16)}\x1b[0m ${out}`);
    }
    console.log('');
  }

  // And the topology statement itself, over a protocol that is not HTTP. The line
  // below is the entire difference between a monolith and a split — `tcp` is the
  // scheme `socket-transport.ts` registered, so a second frond on `http://` would
  // simply be carried by the transport `@fougere/transport-http` registered.
  const consumer = await createApp({
    ...(await appOptionsOf(`${import.meta.dirname}/empty`)),
    remotes: { sensors: `tcp://127.0.0.1:${socket.port}` },
  });

  type Facade = Record<string, (...args: unknown[]) => Promise<unknown>>;
  const facade = consumer.resolve<Facade>('Facade<ReadingHandler>');
  console.log(
    '  \x1b[1mconsumer.resolve("Facade<ReadingHandler>").list()\x1b[0m  \x1b[2m— remotes: tcp://\x1b[0m',
  );
  console.log(
    `    \x1b[2m${'via remotes:'.padEnd(16)}\x1b[0m ${render(await facade.list!())}\n`,
  );

  await consumer.dispose();
  await app.dispose();
  await http.close();
  socket.server.close();
  paths.forEach(([, t]) => (t as { close?: () => void }).close?.());
  process.exit(0);
}

await main();
