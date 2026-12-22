import { decoded } from '../dispatch/decoded.js';
import { dynamicOperations } from '../entry/facade.js';
import { runMiddlewares, type AppMiddleware } from '../wire/AppMiddleware.js';
import { FougereError } from '../wire/FougereError.js';
import { Invocation } from '../wire/Invocation.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationContext } from '../wire/OperationContext.js';
import type { StateShape } from '../wire/StateShape.js';
import type { RemoteRouter } from './RemoteRouter.js';

type Operations = Record<string, (invocation?: InvocationContext) => Promise<unknown>>;

/** The facade of an address another process serves; a caller cannot tell it from a local one. */
export class RemoteFacade {
  constructor(
    private readonly address: string,
    private readonly router: RemoteRouter,
    private readonly middlewares: () => AppMiddleware[],
    private readonly state: StateShape,
  ) {}

  operations(): Operations {
    return dynamicOperations((operation) => (received?: InvocationContext) => this.call(operation, received)) as Operations;
  }

  private async call(op: string, received: InvocationContext = Invocation.empty): Promise<unknown> {
    const { address } = this;
    const { frond, transport, outputs, kinds } = await this.router.route(address);
    const state = received.fromAnotherProcess ? { ...received.state } : this.state.judge(received.state, address, op);
    const entered = { ...state };
    const context: OperationContext = {
      address,
      frond,
      operation: op,
      kind: kinds.get(op) ?? 'command',
      args: [],
      state,
      invocation: { ...received, state },
      toAnotherProcess: true,
    };

    const send = async () => transport(
      { frond, address, op },
      { ...context.invocation!, state: this.state.judge(context.state, address, op, entered) },
    );
    const answer = await this.addressing(op, () => runMiddlewares(this.middlewares(), context, () => this.addressing(op, send)));
    const contract = outputs.get(op);

    return decoded(contract?.output, answer, contract?.cardinality);
  }

  /** A refusal names the operation it came from, before a middleware reads it as after. */
  private async addressing(op: string, step: () => Promise<unknown>): Promise<unknown> {
    try {
      return await step();
    } catch (error) {
      throw error instanceof FougereError ? error.at(this.address, op) : error;
    }
  }
}
