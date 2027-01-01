import type { DeclaredError } from '../wire/OperationRefusals.js';
import type { SchemaView } from '@fougere/schema';
import type { DeclaredOutput, DeclaredParams } from '../wire/DeclaredType.js';

/**
 * An operation written by hand: what TypeScript erases of its method.
 * Ex: `publish: { params: { id: [Post, 'id'] }, output: Post }`.
 */
export interface DeclaredOperation {
  /** Every parameter, in the order the method takes them. */
  params: DeclaredParams;
  /** What the request body is judged against, when several parameters could be it, or none. */
  input?: SchemaView;
  output?: DeclaredOutput;
  /** What it refuses. The scan follows the `throw`s; a list written here is taken as stated. */
  errors?: DeclaredError[];
  description?: string;
}
