import { Collect, type FrondDeclaration, type InvocationContext } from '@fougere/core';
import { entity, json, nullable, type Entity } from '@fougere/schema';

/** Who is signed in on a call, as the auth frond's `session.get`; nobody is `{ user: null }`. */
export class SessionOperation {
  constructor(private readonly user: Entity) {}

  get declaration(): Required<Pick<FrondDeclaration, 'collectors' | 'handlers'>> {
    const { user } = this;

    class Session extends entity({ user: nullable(json(user)) }) {}

    return {
      collectors: [{ ctor: SessionCollector, extends: [Collect, user] }],
      handlers: [
        {
          ctor: SessionHandler,
          operations: {
            get: {
              params: { signedIn: { type: user, optional: true as const } },
              output: Session,
            },
          },
        },
      ],
    };
  }
}

class SessionCollector extends Collect<unknown> {
  async collect(context: InvocationContext) {
    return context.state.user;
  }
}

class SessionHandler {
  async get(signedIn?: unknown) {
    return { user: signedIn ?? null };
  }
}
