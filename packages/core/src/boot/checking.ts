import { WITHOUT_GLOBAL_INSTALL } from '../command.js';
import { BootError } from '../BootError.js';
import type { App } from './App.js';
import type { Extension } from './Extension.js';

/**
 * The schema check every boot runs: the database is read against the entities, never written.
 *
 * Documented: [lifecycle](https://fougere.dev/docs/run/lifecycle).
 */
export function checking(pending?: (app: App) => Promise<readonly string[]>): Extension {
  if (!pending) return { name: 'schema' };

  return {
    name: 'schema',
    up: async (app: App) => {
      const pendingChanges = await pending(app);
      if (pendingChanges.length === 0) return;

      throw new BootError({
        code: 'schema-behind',
        message:
          `The database is missing ${pendingChanges.length} change(s) from the entities:\n` +
          pendingChanges.map((line) => `  ${line}`).join('\n') +
          '\nOn your machine: fougere migrate --latest --apply' +
          '\nOn a shared database: fougere freeze, then fougere migrate --apply' +
          `\n${WITHOUT_GLOBAL_INSTALL}`,
      });
    },
  };
}

/** The schema slot filled by a process that writes its own schema — its database is born with it. */
export function migrating(
  migrate?: (app: App) => void | string | Promise<void | string>,
  report?: (message: string) => void,
): Extension {
  if (!migrate) return { name: 'schema' };

  return {
    name: 'schema',
    up: async (app: App) => {
      const message = await migrate(app);
      if (message) report?.(message);
    },
  };
}
