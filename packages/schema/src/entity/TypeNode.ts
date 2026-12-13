import type { SchemaView } from '../SchemaView.js';

/**
 * A generic type written as a value, where TypeScript erases it.
 * Ex: `Create(Post)`, for `Create<Post>`.
 */
export interface TypeNode {
  readonly of: string;
  readonly args: readonly SchemaView[];
}
