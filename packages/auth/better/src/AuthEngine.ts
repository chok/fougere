import { betterAuth } from 'better-auth';
import { createId } from '@paralleldrive/cuid2';
import type { App, AuthRuntime } from '@fougere/core';
import type { Container } from '@fougere/container';
import { AuthAdapter } from './adapter/AuthAdapter.js';
import type { AuthModels } from './AuthModels.js';
import { AuthRows } from './AuthRows.js';
import type { BetterAuthOptions } from './BetterAuthOptions.js';
import { UserFields } from './entity/UserFields.js';
import { Providers } from './Providers.js';

/** better-auth over the rows of an app. */
export class AuthEngine {
  static readonly FROND = 'auth';

  readonly basePath: string;

  constructor(private readonly options: BetterAuthOptions, private readonly models: AuthModels) {
    this.basePath = options.basePath ?? '/auth';
  }

  startIn(app: App): AuthRuntime {
    const { secret, baseUrl, trustedOrigins, sessionTtl } = this.options;
    const providers = new Providers(this.options.providers);
    const { transaction } = app.container.resolve<Container>(`frond:${AuthEngine.FROND}`).resolve<AuthRows>(AuthRows.KEY);
    const engine = betterAuth({
      database: AuthAdapter.database(this.models.storagesIn(app), (work) => transaction.run((storages) => work(this.models.named(storages)))),
      secret,
      baseURL: baseUrl,
      basePath: this.basePath,
      trustedOrigins,
      advanced: { database: { generateId: () => createId() } },
      session: sessionTtl ? { expiresIn: sessionTtl / 1000 } : undefined,
      emailAndPassword: providers.password,
      socialProviders: providers.social,
      plugins: providers.plugins,
      user: { additionalFields: new UserFields(this.models.user).additional },
    });

    return { handler: engine.handler, api: engine.api as Record<string, unknown>, basePath: this.basePath };
  }
}
