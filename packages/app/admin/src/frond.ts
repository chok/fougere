import { declaredTopologyOf, frond, type App, type FrondDescriptor, type TopologyReport } from '@fougere/core';
import { AdminAccess } from './frond/AdminAccess.js';
import { AdminHandler } from './frond/AdminHandler.js';
import type { AdminTopology } from './frond/AdminTopology.js';

export { AdminAccess } from './frond/AdminAccess.js';
export { AdminHandler } from './frond/AdminHandler.js';
export type { AdminTopology } from './frond/AdminTopology.js';

function topologyOf(app: App): AdminTopology {
  if (app.container.has('TopologyReport')) {
    return { ...app.container.resolve<() => TopologyReport>('TopologyReport')(), counted: true };
  }

  return { since: Date.now(), active: 0, fronds: [], edges: [], declared: declaredTopologyOf(app), counted: false };
}

/**
 * The admin's server half, extended by the project to say who may read it.
 * Ex: `fronds: { '@fougere/admin/frond': {}, admin: { extends: '@fougere/admin/frond' } }`.
 */
export default function adminFrond(): FrondDescriptor {
  return frond('@fougere/admin/frond', {
    providers: [{ ctor: AdminAccess, deps: [], abstract: true }],
    handlers: [{
      ctor: AdminHandler,
      deps: ['AdminAccess', 'AdminTopology'],
      operations: {
        readTopology: { cardinality: 'none', binding: [{ name: 'call', optional: false, source: { kind: 'context' } }] },
      },
    }],
    extensions: [{
      name: 'admin',
      up(app: App) {
        app.container.registerValue('AdminTopology', () => topologyOf(app));
      },
    }],
  });
}
