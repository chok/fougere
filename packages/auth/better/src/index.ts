import { betterAuth as betterAuthLib } from 'better-auth';
import { createId } from '@paralleldrive/cuid2';
import { AUTH, BootError, frond, type App, type AuthRuntime, type FrondDescriptor, type Storage } from '@fougere/core';
import { json, lowerFirst, type Entity, type Schema, type SchemaView } from '@fougere/schema';
import { AuthUser } from './entity/AuthUser.js';
import { AuthVerification } from './entity/AuthVerification.js';
import { authEntities } from './entity/authEntities.js';
import { fougereAdapter, type StorageMap } from './adapter.js';
import { ownFields } from './entity/ownFields.js';
import { sessionOperation } from './session.js';
import { translateCredential, translatePlugins, translateSocial, type FougereProviders } from './FougereProviders.js';

export { AuthUser } from './entity/AuthUser.js';

/** What `fronds: { '@fougere/auth-better': { … } }` hands the factory in fougere.config.ts. */
export interface BetterAuthOptions {
  user?: Entity;
  secret: string;
  baseUrl?: string;
  basePath?: string;
  providers?: FougereProviders;
  trustedOrigins?: string[];
  sessionTtl?: number;
  session?: SchemaView;
  account?: SchemaView;
  verification?: SchemaView;
}

/** The auth provider as a frond: its rows, and the extension that rises where it is served; the session travels without its `token`. */
export function betterAuth(opts: BetterAuthOptions): FrondDescriptor {
  const user = opts.user ?? AuthUser;
  const { AuthSession, AuthAccount } = authEntities(user);
  const models: Record<string, SchemaView> = {
    user,
    session: opts.session ?? AuthSession,
    account: opts.account ?? AuthAccount,
    verification: opts.verification ?? AuthVerification,
  };
  const brought = Object.values(models).filter((schema) => schema !== opts.user);
  const providers = opts.providers ?? {};
  const basePath = opts.basePath ?? '/auth';

  return frond('auth', {
    entities: brought,
    ...sessionOperation(user),
    extensions: [{
      name: 'auth',
      state: { user: json(user as typeof Schema), session: json((models.session as typeof Schema).omit('token')) },
      mount: {
        path: () => basePath,
        answer: (app: App, request) => app.container.resolve<AuthRuntime>(AUTH).handler(request),
      },
      up(app: App) {
        const engine = betterAuthLib({
          database: fougereAdapter(storagesOf(app, models)),
          secret: opts.secret,
          baseURL: opts.baseUrl,
          basePath,
          trustedOrigins: opts.trustedOrigins,
          advanced: { database: { generateId: () => createId() } },
          session: opts.sessionTtl ? { expiresIn: opts.sessionTtl / 1000 } : undefined,
          emailAndPassword: translateCredential(providers),
          socialProviders: translateSocial(providers),
          plugins: translatePlugins(providers),
          user: { additionalFields: ownFields(user) },
        });
        const runtime: AuthRuntime = { handler: engine.handler, api: engine.api as Record<string, unknown>, basePath };

        app.container.registerValue(AUTH, runtime);
      },
    }],
  });
}

export default betterAuth;

function storagesOf(app: App, models: Record<string, SchemaView>): StorageMap {
  return new Map(Object.entries(models).map(([model, schema]) => {
    const entity = lowerFirst(schema.name);
    const storage: Storage | undefined = app.storageFor(entity);
    if (!storage) throw new BootError({ code: 'auth-entity-missing', subject: entity, message: `better-auth writes ${model} into ${entity}, and no frond in this process has that entity.` });

    return [model, storage];
  }));
}
