import {
  frond,
  LogLine,
  type App,
  type Extension,
  type InvocationContext,
} from '@fougere/core';
import KeepHandler from './KeepHandler.js';
import { Recording } from './Recording.js';

export type { CallPage, CallRecord } from '@fougere/core';

export interface CallsOptions {
  /** How many calls are kept. Beyond it, the oldest are dropped and counted. */
  max?: number;
  /** Serves the panel too, on this port of the machine, `true` being a free one. */
  panel?: boolean | number;
}

/**
 * What this process dispatched, kept for `fougere logs` and for the panel.
 * Ex: `platform: [log(), calls({ panel: 4400 })]`.
 *
 * Documented: [the dev panel](https://fougere.dev/docs/run/dev-panel).
 */
export function calls({ max, panel }: CallsOptions = {}): Extension {
  const releases = new WeakMap<App, () => Promise<void>>();

  return {
    name: 'calls',

    fronds: [
      frond('calls', {
        handlers: [
          {
            ctor: KeepHandler,
            deps: ['Recording'],
            operations: {
              record: {
                input: LogLine,
                binding: [
                  {
                    name: 'line',
                    optional: false,
                    source: { kind: 'event', eventName: 'logLine' },
                  },
                ],
              },
            },
          },
        ],
      }),
    ],

    async up(app: App) {
      const recording = new Recording(app, max);
      await recording.start();
      app.container.registerValue('Recording', recording);
      app.serveRpc('calls', ({ input }: InvocationContext) => {
        const { since, run } = (input ?? {}) as { since?: unknown; run?: string };

        return recording.page(Number(since) || 0, run);
      });

      const closePanel = panel
        ? await (
            await import('./panel/PanelServer.js')
          ).PanelServer.open(app, recording, panel === true ? 0 : panel)
        : undefined;
      releases.set(app, async () => {
        recording.stop();
        await closePanel?.();
      });
    },

    async down(app: App) {
      await releases.get(app)?.();
      releases.delete(app);
    },
  };
}
