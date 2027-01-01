import type { DeclaredError } from './OperationRefusals.js';
import type { SchemaView } from '@fougere/schema';
import type { BindingPlan } from './binding.js';
import type { Signature } from './Signature.js';
import type { Cardinality } from './Cardinality.js';

/** The contract of one operation — everything the façade needs to serve a call. */
export interface OperationContract {
  /** Judged on the way in. The view carries its own mode (`partial()` → patch). */
  input?: SchemaView;
  /** Projected on the way out. */
  output?: SchemaView;
  /** Where each argument is read from in the invocation. */
  binding?: BindingPlan;
  /** The operation in words, for a caller that meets it over the wire and has to choose. */
  description?: string;
  /** How MUCH comes back — the half of the return type that `output` cannot say. */
  cardinality?: Cardinality;
  /** The argument names and TYPES — the one thing `binding` cannot say. */
  signature?: Signature;
  /** The refusals this operation can reach, walked from every `throw` upward; the framework's are not here. */
  errors?: DeclaredError[];
}
