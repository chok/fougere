import type { Entity, SchemaView } from '@fougere/schema';
import type { ProviderOptions } from './Providers.js';

/** What `betterAuth()` takes in fougere.config.ts. */
export interface BetterAuthOptions {
  user?: Entity;
  secret: string;
  baseUrl?: string;
  basePath?: string;
  providers?: ProviderOptions;
  trustedOrigins?: string[];
  sessionTtl?: number;
  session?: SchemaView;
  account?: SchemaView;
  verification?: SchemaView;
}
