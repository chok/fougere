import { Topology, type Transport } from '@fougere/core';
import { Apart } from './Apart.js';
import type { Surroundings } from './Surroundings.js';
import type { TestProject } from './TestProject.js';

/** Every process of `processes:` started beside the test, each reaching the others over HTTP. */
export class SplitProcesses implements Surroundings {
  private constructor(
    readonly mounted: readonly string[],
    readonly remotes: Readonly<Record<string, string>>,
    readonly transport: (url: string) => Transport,
    private readonly processes: readonly Apart[],
  ) {}

  static async start(
    project: TestProject,
    transport: (url: string) => Transport,
    hasPlatform: boolean,
  ): Promise<SplitProcesses> {
    const declared = await Promise.all(
      Object.entries(project.config.processes ?? {}).map(async ([name, { fronds }]) => ({
        name,
        fronds,
        port: await Apart.freePort(),
      })),
    );
    const remotes = Object.fromEntries(
      declared.flatMap(({ fronds, port }) =>
        fronds.map((frond) => [frond, `http://127.0.0.1:${port}`] as const),
      ),
    );
    const started = await Promise.allSettled(
      declared.map(({ name, fronds, port }) =>
        Apart.start(project, {
          fronds,
          port,
          remotes: Object.fromEntries(
            Object.entries(remotes).filter(([frond]) => !fronds.includes(frond)),
          ),
          transport,
          platform: hasPlatform
            ? new Topology(project.config).placement(name).platform
            : [],
        }),
      ),
    );
    const processes = started.flatMap((outcome) =>
      outcome.status === 'fulfilled' ? [outcome.value] : [],
    );
    const refused = started.find((outcome) => outcome.status === 'rejected');
    if (refused) {
      await Promise.all(processes.map((process) => process.close()));
      throw refused.reason;
    }

    return new SplitProcesses(
      (await project.frondNames()).filter((name) => !Object.hasOwn(remotes, name)),
      remotes,
      transport,
      processes,
    );
  }

  async close(): Promise<void> {
    await Promise.all(this.processes.map((process) => process.close()));
  }
}
