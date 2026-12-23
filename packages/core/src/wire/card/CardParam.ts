import type { FieldDescriptor } from '@fougere/schema';
import type { BindingSource } from '../binding.js';

/**
 * One parameter of an operation, in the order its method takes them.
 * Ex: `{ name: 'id', from: 'param', schema: { type: 'string' } }`.
 */
export interface CardParam {
  name: string;
  /** Where a request carries it: `input` is the body, whose schema is the operation's `input`. */
  from: BindingSource['kind'];
  optional?: true;
  /** The entity whose row it designates, when it is that row's primary. */
  identifies?: string;
  /** JSON Schema of the value, when it is one. */
  schema?: FieldDescriptor;
}
