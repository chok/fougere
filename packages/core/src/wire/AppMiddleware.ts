import type { OperationContext } from './OperationContext.js';
import type { AppNext } from './AppNext.js';

/** A middleware answers what the chain answered: the same type, whatever it does with the value. */
export type AppMiddleware = <T>(ctx: OperationContext, next: AppNext<T>) => Promise<T>;
