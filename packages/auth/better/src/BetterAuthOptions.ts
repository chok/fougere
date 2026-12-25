import type { Declared } from '@fougere/core';
import type { Entity, SchemaView } from '@fougere/schema';
import type { ProviderOptions } from './Providers.js';

/** What `betterAuth()` takes in fougere.config.ts. */
export interface BetterAuthOptions {
  user?: Entity;
  secret: string;
  baseUrl?: string;
  basePath?: string;
  providers?: ProviderOptions;
  /** The class extending `AuthMailer`, as itself or as `{ ctor: Mailer, deps: ['Logger'] }` when its constructor asks for something. */
  mailer?: Declared;
  trustedOrigins?: string[];
  sessionTtl?: number;
  session?: SchemaView;
  account?: SchemaView;
  verification?: SchemaView;
}
