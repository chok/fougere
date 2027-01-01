import {
  AUTH,
  frond,
  type App,
  type AuthRuntime,
  type FrondDescriptor,
} from '@fougere/core';
import { json, type Schema } from '@fougere/schema';
import { AuthEngine } from './AuthEngine.js';
import { AuthMailer } from './AuthMailer.js';
import { AuthModels } from './AuthModels.js';
import { AuthRows } from './AuthRows.js';
import type { BetterAuthOptions } from './BetterAuthOptions.js';
import { SessionOperation } from './SessionOperation.js';

export { AuthUser } from './entity/AuthUser.js';
export { AuthMailer } from './AuthMailer.js';
export type { BetterAuthOptions };

/** The auth provider as a frond: its rows, and the extension that rises where it is served; the session travels without its `token`. */
export function betterAuth(options: BetterAuthOptions): FrondDescriptor {
  const models = new AuthModels(options);
  const engine = new AuthEngine(options, models);

  return frond(AuthEngine.FROND, {
    entities: models.entities,
    providers: [
      { ctor: AuthRows, name: AuthRows.KEY, deps: [models.transaction] },
      { ctor: AuthMailer, name: AuthEngine.MAILER, abstract: true },
      ...(options.mailer ? [options.mailer] : []),
    ],
    ...new SessionOperation(models.user).declaration,
    extensions: [
      {
        name: AuthEngine.FROND,
        state: {
          user: json(models.user),
          session: json((models.session as typeof Schema).omit('token')),
        },
        mount: {
          path: () => engine.basePath,
          answer: (app: App, request) =>
            app.container.resolve<AuthRuntime>(AUTH).handler(request),
        },
        up: (app: App) => app.container.registerValue(AUTH, engine.startIn(app)),
      },
    ],
  });
}

export default betterAuth;
