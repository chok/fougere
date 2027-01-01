import { frond, type App, type FrondDescriptor } from '@fougere/core';
import { Admin } from './Admin.js';
import { AdminHandler } from './AdminHandler.js';
import { AdminPages } from './AdminPages.js';
import { SettingsCheck } from './SettingsCheck.js';

/**
 * The admin panel as a frond, extended by the project to say who may enter.
 * Ex: `fronds: { admin: { extends: '@fougere/admin' } }`.
 *
 * Documented: [an admin panel](https://fougere.dev/docs/serve/admin).
 */
export default function adminFrond(): FrondDescriptor {
  const name = '@fougere/admin';

  return frond(name, {
    providers: [{ ctor: Admin, deps: [], abstract: true }],
    handlers: [
      {
        ctor: AdminHandler,
        deps: ['Admin'],
        operations: {
          open: {
            cardinality: 'none',
            binding: [
              {
                name: 'call',
                optional: false,
                source: { kind: 'value', type: 'InvocationContext' },
              },
            ],
          },
        },
      },
    ],
    extensions: [
      {
        name: 'admin',
        mount: new AdminPages(name),
        up: (app: App) => {
          SettingsCheck.in(app, name)?.refuse();
        },
      },
    ],
  });
}
