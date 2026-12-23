import { createAppRunner, FougereError, type App } from '@fougere/core';
import { Command, type Typed } from '../../src/command/Command.js';
import { TypedCall } from '../../src/command/TypedCall.js';
import { TypedFlags } from '../../src/command/TypedFlags.js';

/** Drives one operation on the project's app and prints its answer as JSON, wherever `processes:` places it. */
export default class CallCommand extends Command {
  static override readonly readsFlags = true;

  async run(typed: Typed): Promise<void> {
    await this.withApp(async (app) => {
      const call = new TypedCall(app, String(typed.operation));
      const answer = await createAppRunner(app)(call.address, call.invocation(new TypedFlags(process.argv.slice(2))))
        .catch((refusal: unknown) => { throw this.withUsage(refusal, call); });
      this.ui.json(answer);
    });
  }

  /** The flags of the operation itself. */
  override async help(operation: string): Promise<boolean> {
    await this.withApp(async (app) => this.ui.line(new TypedCall(app, operation).help()));

    return true;
  }

  private async withApp(use: (app: App) => Promise<void>): Promise<void> {
    const { bootApp } = await import('@fougere/defaults');
    const app = await bootApp(this.projectRoot(), {});
    try {
      await use(app);
    } finally {
      await app.dispose();
    }
  }

  private withUsage(refusal: unknown, call: TypedCall): unknown {
    return refusal instanceof FougereError && refusal.code === 'VALIDATION_FAILED' ? new Error(`${refusal.message}\n${call.usage()}`) : refusal;
  }
}
