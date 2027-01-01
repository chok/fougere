import type { Transport } from '@fougere/core';
import { CallServer } from './CallServer.js';
import type { RunningReceiver } from './RunningReceiver.js';
import type { ServeOptions } from './ServeOptions.js';

/** Starts a receiver other processes call, on loopback unless `hosts` says otherwise. */
export function serve(
  runner: Transport,
  options: ServeOptions = {},
): Promise<RunningReceiver> {
  return new CallServer(runner, options).start();
}
