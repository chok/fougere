import type { FrondConfig } from '@fougere/core';
import AsideHandler from './handlers/AsideHandler.js';

export default {
  pipes: { bookLent: ['MaskHandler', 'StampHandler'] },
  ports: { Notifier: ['Retrying', 'MailNotifier'] },
  surfaces: { admin: ['author'] },
  protocols: { rest: { path: '/shelf' } },
  operations: {
    'form.state': { rest: { path: '/cart' } },
    'form.described': { kind: 'query' },
    'form.plain': { handler: AsideHandler, method: 'answered' },
  },
} satisfies FrondConfig;
