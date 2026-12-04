import { createLocalRunner, migrating, type Extension } from '@fougere/core';
import { boot, resolveStorage } from '@fougere/defaults';
import { serve } from '@fougere/transport-http';

/** A process of `processes:` started beside a test, answering on a port the system chose. */
export class Apart {
  private constructor(readonly url: string, readonly close: () => Promise<void>) {}

  /** Boot the fronds a process runs, in memory, and answer the call envelope for them on loopback. */
  static async start(root: string, fronds: readonly string[], named: boolean, platform: readonly Extension[]): Promise<Apart> {
    const storage = resolveStorage({ main: named ? { type: 'sqlite', path: ':memory:' } : { type: 'memory' } });
    const app = await boot({
      root,
      only: [...fronds],
      remotes: {},
      config: { fronds: {}, platform: [...platform] },
      storage: () => storage,
      extensions: [migrating(storage.migrate)],
    });
    const receiver = await serve(createLocalRunner(app), { port: 0 });

    return new Apart(`http://127.0.0.1:${receiver.port}`, async () => {
      await receiver.close();
      await app.dispose();
    });
  }
}
