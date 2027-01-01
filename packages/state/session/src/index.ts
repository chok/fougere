/** `session` — a caller's state kept in a row, the caller holding only a reference to it. Registered at import. */
import '@fougere/state-cookie';
import { frond, States, type WrittenName } from '@fougere/core';
import { Format, type Accepted } from '@fougere/schema';
import { Session, type Names } from './Session.js';
import StateSession from './StateSession.js';

export { default as StateSession } from './StateSession.js';

/** `maxAge`, in seconds, is how long a caller may stay away — 30 days when nothing says. */
const SESSION = Format.object('state/session').key('maxAge', Format.count).closed();

export type SessionOptions = Accepted<typeof SESSION>;

declare module '@fougere/core' {
  interface FougereStates {
    session: SessionOptions;
  }
}

const sessions = new WeakMap<object, Session>();

States.register('session', {
  over: 'http',
  format: SESSION,
  fronds: [frond('session', { entities: [StateSession] })],
  read: async (carrier, names, storageFor) => {
    const session = await Session.open(carrier, names as Names, storageFor);
    sessions.set(carrier as object, session);

    return session.tokens(names as Names);
  },
  write: async (carrier, written) => {
    await sessions
      .get(carrier as object)!
      .write(written as readonly WrittenName<SessionOptions>[]);
  },
});
