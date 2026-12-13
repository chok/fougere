import type { SchemaDescriptor } from '@fougere/schema';
import type { OperationContract } from '../OperationContract.js';
import type { CardParam } from './CardParam.js';
import type { OperationKind } from '../OperationKind.js';

/** One operation, as a caller from another process meets it. */
export interface CardOp extends Pick<OperationContract, 'description' | 'cardinality' | 'errors'> {
  name: string;
  /** JSON Schema of what it accepts, when the contract names a view. */
  input?: SchemaDescriptor;
  /** JSON Schema of what it emits, when the contract names one. */
  output?: SchemaDescriptor;
  kind: OperationKind;
  /** What its method takes, in order. */
  params: CardParam[];
  /** The fact this op is handed when it is announced — its `Fact<T>`, which IS the subscription. */
  listens?: string;
}
