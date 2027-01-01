import { createServer } from 'node:net';
import {
  createLocalRunner,
  migrating,
  type Extension,
  type Transport,
} from '@fougere/core';
import { boot } from '@fougere/defaults';
import { serve } from '@fougere/transport-http';
import { OutputJudge } from './OutputJudge.js';
import type { TestProject } from './TestProject.js';

interface ApartOptions {
  fronds: readonly string[];
  port: number;
  /** Where the fronds it does not run answer. */
  remotes: Readonly<Record<string, string>>;
  transport: (url: string) => Transport;
  platform: readonly Extension[];
}

/** A process of `processes:` started beside a test, on loopback, its rows in memory. */
export class Apart {
  private constructor(readonly close: () => Promise<void>) {}

  /** A port the system has free, for a process whose address the others must know before it starts. */
  static async freePort(): Promise<number> {
    const server = createServer();
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const { port } = server.address() as { port: number };
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });

    return port;
  }

  static async start(
    project: TestProject,
    { fronds, port, remotes, transport, platform }: ApartOptions,
  ): Promise<Apart> {
    const storage = project.storage();
    const app = await boot({
      root: project.root,
      only: [...fronds],
      remotes: { ...remotes },
      remoteTransport: transport,
      config: { fronds: {}, platform: [...platform] },
      storage: () => storage,
      extensions: [migrating(storage.migrate)],
    });
    OutputJudge.watch(app);
    const receiver = await serve(createLocalRunner(app), { port });

    return new Apart(async () => {
      await receiver.close();
      await app.dispose();
    });
  }
}
