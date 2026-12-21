import { createServer } from 'node:net';
import { createLocalRunner, migrating, type Extension, type Transport } from '@fougere/core';
import { boot, resolveStorage } from '@fougere/defaults';
import { serve } from '@fougere/transport-http';
import { OutputJudge } from './OutputJudge.js';

/** A process of `processes:` started beside a test, on loopback, reaching the others where they answer. */
export class Apart {
  private constructor(readonly url: string, readonly close: () => Promise<void>) {}

  /** A port the system has free, for a process whose address the others must know before it starts. */
  static async freePort(): Promise<number> {
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as { port: number };
    await new Promise<void>((resolve) => server.close(() => resolve()));

    return port;
  }

  /** Boot the fronds a process runs, in memory, and answer the call envelope for them on `port`. */
  static async start(process: {
    root: string;
    fronds: readonly string[];
    port: number;
    remotes: Readonly<Record<string, string>>;
    transport: (url: string) => Transport;
    named: boolean;
    platform: readonly Extension[];
  }): Promise<Apart> {
    const storage = resolveStorage({ main: process.named ? { type: 'sqlite', path: ':memory:' } : { type: 'memory' } });
    const app = await boot({
      root: process.root,
      only: [...process.fronds],
      remotes: { ...process.remotes },
      remoteTransport: process.transport,
      config: { fronds: {}, platform: [...process.platform] },
      storage: () => storage,
      extensions: [migrating(storage.migrate)],
    });
    OutputJudge.watch(app);
    const receiver = await serve(createLocalRunner(app), { port: process.port });

    return new Apart(`http://127.0.0.1:${receiver.port}`, async () => {
      await receiver.close();
      await app.dispose();
    });
  }
}
