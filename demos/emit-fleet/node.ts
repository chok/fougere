/**
 * One device. Run it three times with a different `NODE_ID`.
 *
 * `fronds: ['fleet', 'node']` — the same project, the other subset. On a Raspberry Pi this
 * is the whole of what gets deployed.
 *
 * It reconnects. Without that, one lost link and the device is deaf until someone walks to
 * it with a keyboard — on a fleet, the difference between a demo and a deployment.
 */
import { connect, type Socket } from 'node:net';
import { createApp, createLocalRunner } from '@fougere/core';
import { layerOf, resolveStorage, appOptionsOf } from '@fougere/defaults';
import '@fougere/adapter-env';
import { Project, ProjectFile } from '@fougere/core/node';
import type { App } from '@fougere/core';

const PORT = Number(process.env.FLEET_PORT ?? 4500);
const ME = process.env.NODE_ID ?? 'sensor-1';

async function main() {
  const { createJiti } = await import('jiti');
  const jiti = createJiti(import.meta.url, {
    interopDefault: false,
    // `@fronds/<name>` is how a frond names its neighbour; the loader has to know it.
    alias: await new Project(import.meta.dirname).aliases(),
  });
  ProjectFile.loader = (path) => jiti.import(path) as Promise<Record<string, unknown>>;

  let live: Socket | undefined;

  const app: App = await createApp({
    ...(await appOptionsOf(import.meta.dirname, { only: ['fleet', 'node'] })),
    // Which device this is, read from NODE_ID as the `Node` value the handler asks for.
    ...layerOf(resolveStorage({ env: { type: 'env', values: ['Node'] } })),
    // Upward, on the very socket the device opened. A NAT lets nothing in; it lets this out.
    onEmit: (event, payload) => {
      live?.write(`${JSON.stringify({ event, payload })}\n`);
    },
  });

  /** Reconnect with a backoff that stops growing — a device may be down for hours. */
  const dial = (wait = 500) => {
    const socket = connect(PORT, '127.0.0.1');
    let buffer = '';

    socket.on('connect', () => {
      live = socket;
      // The handshake, derived: `listensTo()` comes off `Event<Recalibrate>` in the handler.
      socket.write(`${JSON.stringify({ id: ME, subscribe: app.listensTo() })}\n`);
      console.log(
        `\x1b[36m[${ME}]\x1b[0m connected — listens to ${app.listensTo().join(', ')}`,
      );
    });

    socket.setEncoding('utf8');
    socket.on('data', (chunk) => {
      buffer += chunk;
      let cut: number;
      while ((cut = buffer.indexOf('\n')) >= 0) {
        const { event, payload } = JSON.parse(buffer.slice(0, cut)) as {
          event: string;
          payload: unknown;
        };
        buffer = buffer.slice(cut + 1);
        void app
          .deliver(event, payload)
          .catch((cause) =>
            console.log(
              `\x1b[31m[${ME}]\x1b[0m ${event} refused: ${(cause as Error).message}`,
            ),
          );
      }
    });

    let done = false;
    const retry = () => {
      if (done) return;
      done = true;
      live = undefined;
      socket.destroy();
      console.log(`\x1b[2m[${ME}] link down — retrying in ${wait}ms\x1b[0m`);
      setTimeout(() => dial(Math.min(wait * 2, 5000)), wait);
    };
    socket.on('error', retry);
    socket.on('close', retry);
  };

  dial();

  const run = createLocalRunner(app);
  setInterval(() => {
    void run(
      { address: 'sensor', op: 'recordReading' },
      { params: { node: ME }, query: {}, input: undefined, state: {} },
    );
  }, 4000);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
