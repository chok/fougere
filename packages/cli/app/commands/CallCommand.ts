import {
  createAppRunner,
  LogThreshold,
  type App,
  type FougereConfig,
} from '@fougere/core';
import { Project } from '@fougere/core/node';
import { CallFailure } from '../../src/command/CallFailure.js';
import { Command, type Typed } from '../../src/command/Command.js';
import { TypedCall } from '../../src/command/TypedCall.js';
import { TypedFlags } from '../../src/command/TypedFlags.js';

/** Drives one operation on the project's app and prints its answer as JSON, wherever `processes:` places it. */
export default class CallCommand extends Command {
  static override readonly example: string = 'fougere call post.create --title Hi';

  static override readonly readsFlags = true;

  /** What holds no row, or holds it for as long as the process lives. */
  private static readonly PASSING_SOURCES: ReadonlySet<unknown> = new Set([
    'memory',
    'env',
  ]);

  async run(typed: Typed): Promise<void> {
    await this.withApp(async (app, config) => {
      const call = new TypedCall(app, String(typed.operation));
      const invocation = call.invocation(new TypedFlags(process.argv.slice(2)));
      const answer = await createAppRunner(app)(call.address, invocation).catch(
        (cause: unknown) => {
          throw new Error(
            new CallFailure(cause, { app, config, root: this.projectRoot() }).message(
              call.usage(),
            ),
            { cause },
          );
        },
      );

      this.ui.json(answer);
      if (call.writesHere() && this.forgetsRows(config)) {
        this.ui.caution(
          'Nothing of this is kept: the project has no sources:.\nTo keep rows: https://fougere.dev/docs/data/storage',
        );
      }
    });
  }

  /** The flags of the operation itself. */
  override async help(operation: string): Promise<boolean> {
    await this.withApp(async (app) => this.ui.line(new TypedCall(app, operation).help()));

    return true;
  }

  /** One call opens no panel: what a start has to say is read in `fougere dev`, and what fails is said once, here. */
  private async withApp(
    use: (app: App, config: FougereConfig) => Promise<void>,
  ): Promise<void> {
    const { bootApp } = await import('@fougere/defaults');
    const level = LogThreshold.fromEnvironment();
    const root = this.projectRoot();
    LogThreshold.level = level ?? 'silent';
    const app = await bootApp(root, {
      extensions: [{ name: 'calls' }, ...(level === undefined ? [{ name: 'log' }] : [])],
    });
    LogThreshold.level = level ?? 'warn';
    try {
      await use(app, await new Project(root).config());
    } finally {
      await app.dispose();
    }
  }

  private forgetsRows({ sources = {} }: FougereConfig): boolean {
    return Object.values(sources).every((source) =>
      CallCommand.PASSING_SOURCES.has((source as { type?: string }).type),
    );
  }
}
