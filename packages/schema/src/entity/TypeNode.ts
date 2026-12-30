import type { SchemaView } from '../SchemaView.js';

/**
 * A generic type in a `fronds.ts` written by hand.
 * Ex: `Create(Post)` for `Create<Post>`.
 */
export interface TypeNode {
  readonly of: string;
  readonly args: readonly SchemaView[];
}
