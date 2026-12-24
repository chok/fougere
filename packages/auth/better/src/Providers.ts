import { genericOAuth } from 'better-auth/plugins';
import type { BetterAuthOptions, BetterAuthPlugin } from 'better-auth';
import type { OIDCProviderConfig } from './OIDCProviderConfig.js';

interface SocialProvider {
  clientId: string;
  clientSecret: string;
  scope?: string[];
}

/** Every way a person may sign in. */
export interface ProviderOptions {
  credential?: {
    minPasswordLength?: number;
    maxPasswordLength?: number;
    autoSignIn?: boolean;
  };
  google?: SocialProvider;
  github?: SocialProvider;
  facebook?: SocialProvider;
  apple?: SocialProvider;
  discord?: SocialProvider;
  microsoft?: SocialProvider;
  oidc?: Record<string, OIDCProviderConfig>;
}

/** The ways a person may sign in, as better-auth is told of them. */
export class Providers {
  private static readonly SCOPES = ['openid', 'email', 'profile'];

  constructor(private readonly options: ProviderOptions = {}) {}

  get password(): NonNullable<BetterAuthOptions['emailAndPassword']> {
    const { credential } = this.options;

    return credential ? { enabled: true, ...credential } : { enabled: false };
  }

  get social(): NonNullable<BetterAuthOptions['socialProviders']> {
    const { credential: _password, oidc: _companies, ...social } = this.options;

    return social as NonNullable<BetterAuthOptions['socialProviders']>;
  }

  /** The providers better-auth does not know by name, each found from where it says it is. */
  get plugins(): BetterAuthPlugin[] {
    const config = Object.entries(this.options.oidc ?? {}).map(([name, provider]) => Providers.openId(name, provider));

    return config.length > 0 ? [genericOAuth({ config })] : [];
  }

  private static openId(name: string, { id, issuer, scopes, ...rest }: OIDCProviderConfig) {
    return {
      ...rest,
      providerId: id ?? name,
      discoveryUrl: `${issuer.replace(/\/$/, '')}/.well-known/openid-configuration`,
      scopes: scopes ?? Providers.SCOPES,
    };
  }
}
