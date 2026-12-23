import { createAppRunner } from '@fougere/core';
import { projectRootOf } from '@fougere/core/node';
import type { App } from '@fougere/core';
import type { ui as createUi } from '../../src/ui.js';
import { TypedCall } from '../../src/call/TypedCall.js';
import { TypedFlags } from '../../src/call/TypedFlags.js';

type Ui = ReturnType<typeof createUi>;

/** Drives one operation on the project's app and prints the result, wherever `processes:` places it. */
export default class CallCommand {
  constructor(_app: App, private ui: Ui) {}

  async run(raw: Record<string, unknown>) {
    const target = raw.operation as string | undefined;
    if (!target?.includes('.')) {
      throw new Error('Usage: fougere call <address>.<op> [--field value …] — post.list, post.create --title …');
    }

    const { bootApp } = await import('@fougere/defaults');
    const app = await bootApp(projectRootOf(process.cwd()), {});
    try {
      const call = new TypedCall(app, target);
      const result = await createAppRunner(app)(call.address, call.invocation(new TypedFlags(process.argv.slice(2))));
      this.ui.note(JSON.stringify(result, null, 2), target);
    } finally {
      await app.dispose();
    }
  }
}
