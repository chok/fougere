import type { App } from '@fougere/core';
import { Terminal } from './Terminal.js';

export { positionalOf } from './positional.js';

/**
 * Every operation of every frond as an oclif command, grouped by address.
 * Ex: `product:list`.
 */
export function commandsOf(app: App): Terminal['commands'] {
  return new Terminal(app).commands;
}

/** Runs the app's operations as a CLI. */
export async function serve(
  app: App,
  argv: string[] = process.argv.slice(2),
): Promise<void> {
  await new Terminal(app).run(argv);
}
