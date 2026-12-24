import type { AnyHandler, FacadeName } from '@fougere/core/contract';

export interface FormOptions {
  /** Command the submit rides. Default: 'create'. */
  op?: string;
  /** The facade the submit goes to. Default: the one named like the entity — `post` for `Post`. */
  to?: FacadeName<AnyHandler, string>;
  /** The row being edited, as a query answered it; none, and the form creates one. */
  initial?: object | null;
  /** Call params designating the target (edit mode: { id }). */
  params?: Record<string, string>;
}
