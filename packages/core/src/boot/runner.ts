/** A Transport built from an app — the two ways a call enters this process. */
import type { App } from './App.js';
import type { Transport } from '../wire/Transport.js';
import { createTransportEntry } from '../entry/transport.js';

/** Build the local runner — the reference realization of Transport. */
export function createLocalRunner(app: App, surface?: string): Transport {
  return createTransportEntry(app.local, surface);
}

/** The local runner as another process reaches it: what a receiver runs, with no wire in between. */
export function createPeerRunner(app: App, surface?: string): Transport {
  const local = createLocalRunner(app, surface);

  return (call, invocation) => local(call, { ...invocation, fromAnotherProcess: true });
}

/** The app runner: a call follows the app's topology, local or remote. */
export function createAppRunner(app: App, surface?: string): Transport {
  return createTransportEntry(app, surface);
}
