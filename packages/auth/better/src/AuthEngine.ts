import { betterAuth } from 'better-auth';
import { createId } from '@paralleldrive/cuid2';
import { BootError, type App, type AuthRuntime } from '@fougere/core';
import type { Container } from '@fougere/container';
import { AuthAdapter } from './adapter/AuthAdapter.js';
import type { AuthMailer } from './AuthMailer.js';
import type { AuthModels } from './AuthModels.js';
import { AuthRows } from './AuthRows.js';
import type { BetterAuthOptions } from './BetterAuthOptions.js';
import { UserFields } from './entity/UserFields.js';
import { Providers } from './Providers.js';

/** better-auth over the rows of an app. */
export class AuthEngine {
  static readonly FROND = 'auth';

  static readonly MAILER = 'AuthMailer';

  readonly basePath: string;

  constructor(
    private readonly options: BetterAuthOptions,
    private readonly models: AuthModels,
  ) {
    this.basePath = options.basePath ?? '/auth';
  }

  /** better-auth signs with a key everybody knows when it is handed none. */
  private get secret(): string {
    const { secret } = this.options;
    if (secret) return secret;

    throw new BootError({
      code: 'auth-secret-missing',
      subject: 'betterAuth.secret',
      message:
        'It is empty, so anybody could sign a session. Set the variable it is read from: openssl rand -base64 32 writes one.',
      filePath: 'fougere.config.ts',
    });
  }

  startIn(app: App): AuthRuntime {
    const { baseUrl, trustedOrigins, sessionTtl } = this.options;
    const providers = new Providers(this.options.providers);
    const scope = app.container.resolve<Container>(`frond:${AuthEngine.FROND}`);
    const { transaction } = scope.resolve<AuthRows>(AuthRows.KEY);
    const mailer = scope.has(AuthEngine.MAILER)
      ? scope.resolve<AuthMailer>(AuthEngine.MAILER)
      : undefined;
    const engine = betterAuth({
      database: AuthAdapter.database(this.models.storagesIn(app), (work) =>
        transaction.run((storages) => work(this.models.named(storages))),
      ),
      secret: this.secret,
      baseURL: baseUrl,
      basePath: this.basePath,
      trustedOrigins,
      advanced: { database: { generateId: () => createId() } },
      session: sessionTtl ? { expiresIn: sessionTtl / 1000 } : undefined,
      emailAndPassword: {
        ...providers.password,
        ...(mailer && {
          sendResetPassword: ({ user, url }) => mailer.resetPassword(user as never, url),
        }),
      },
      socialProviders: providers.social,
      plugins: providers.plugins,
      user: { additionalFields: new UserFields(this.models.user).additional },
    });

    return { handler: engine.handler, api: engine.api, basePath: this.basePath };
  }
}
