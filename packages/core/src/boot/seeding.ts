import type { App } from './App.js';
import type { Extension } from './Extension.js';
import { Seeds } from './Seeds.js';

/** The boot's seeding step, named so a host can replace it. */
export function seeding(report?: (message: string) => void): Extension {
  return {
    name: 'seeds',
    up: async (app: App) => {
      const seeds = Seeds.in(app.fronds);
      if (seeds.cycles.length > 0) {
        report?.(
          `  ${seeds.cycles.map((cycle) => cycle.join(' → ')).join(', ')}: each names the next by ref(), and no order ` +
            'plants them all — the source may refuse a row that names one not planted yet',
        );
      }
      await seeds.plant(app, report);
    },
  };
}
