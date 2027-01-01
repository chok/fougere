import type { DeclaredError } from '../wire/OperationRefusals.js';
import type { Subject } from './Subject.js';
/** A discovered collector (resolves handler input params from invocation context). */
export interface CollectorEntry extends Subject {
  /** Registration key of the TYPE this collector resolves — 'user', 'ability'. */
  typeName: string;
  /** What each of its methods refuses; those of `collect` and `missing` join the `errors` of the ops asking for it. */
  errors?: Record<string, DeclaredError[]>;
}
