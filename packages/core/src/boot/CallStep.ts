import type { Container } from '@fougere/container';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import { Call } from '../wire/Call.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import { StepPort } from './StepPort.js';

/** The step around a call: `Dispatcher`, whose wrappers are handed each call as the `Call` it is. */
export class CallStep extends StepPort {
  static readonly DISPATCHER = new CallStep(
    'Dispatcher',
    'dispatch',
    'the rest of the call',
  );

  /** A chain in front of the dispatch as a middleware of it — the frond's, or one handler's. */
  middleware(scope: Container, key: string): AppMiddleware {
    return async (context, next) => {
      const call = new Call(
        new RouteAddress({ address: context.address, operation: context.operation }),
        context.invocation,
      );

      return (await this.hand(scope, key, call, next)) as never;
    };
  }
}
