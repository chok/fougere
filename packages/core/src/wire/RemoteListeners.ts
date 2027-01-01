import type { RemoteListener } from './RemoteListener.js';

/** Who listens to an event in another process — answered by the remote router, read by the emission. */
export interface RemoteListeners {
  listenersOf(
    event: string,
  ): Promise<{ listeners: RemoteListener[]; unreachable: string[] }>;
}
