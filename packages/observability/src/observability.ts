import { frond, LogLine, type App, type Extension, type LogSink } from '@fougere/core';
import ExportHandler from './logs/ExportHandler.js';
import type { ObservabilityOptions } from './ObservabilityOptions.js';
import { ObservedApp } from './ObservedApp.js';

/**
 * Observe this process — one member of the ascent.
 *
 * Documented: [observability](https://fougere.dev/docs/run/observe).
 */
export function observability(options: ObservabilityOptions = {}): Extension {
  const observed = new WeakMap<App, ObservedApp>();

  return {
    name: 'observability',

    fronds: [
      frond('observability', {
        handlers: [
          {
            ctor: ExportHandler,
            deps: ['LogExport'],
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

    async up(app) {
      const watched = new ObservedApp(app, options);
      observed.set(app, watched);
      const take: LogSink = (line) => watched.line(line);
      app.container.registerValue('LogExport', { take });
      await watched.watch();
    },

    async down(app) {
      await observed.get(app)?.release();
      observed.delete(app);
    },
  };
}
