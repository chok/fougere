import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { ArgumentResolver } from './ArgumentResolver.js';

/** What completes a handler's answer before its view projects it. */
export interface Presentation {
  present(
    answer: unknown,
    invocation: InvocationContext,
    args: ArgumentResolver,
    contract: OperationContract,
  ): Promise<unknown>;
}
