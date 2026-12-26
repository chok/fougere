import { FougereError } from '@fougere/error';
import { runMiddlewares, type AppMiddleware } from '../wire/AppMiddleware.js';
import { Invocation } from '../wire/Invocation.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationContext } from '../wire/OperationContext.js';
import type { StateShape } from '../wire/StateShape.js';

/** What a call says of the operation it reaches, before anything is sent. */
type Reached = Omit<OperationContext, 'args' | 'state' | 'invocation'>;

/** One call through the classes in front of its address, the same whether this process answers it or another one does. */
export class OperationCall {
  private constructor(
    private readonly context: OperationContext & { invocation: InvocationContext },
    private readonly state: StateShape,
    private readonly enteredState: Record<string, unknown>,
  ) {}

  /** Takes the call in; the process that sent it has already judged its state. */
  static receive(reached: Reached, sent: Partial<InvocationContext> | undefined, shape: StateShape): OperationCall {
    const received = Invocation.from(sent);
    const state = received.fromAnotherProcess
      ? { ...received.state }
      : shape.judge(received.state, reached.address, reached.operation);

    return new OperationCall({ ...reached, args: [], state, invocation: received.withState(state) }, shape, { ...state });
  }

  /** Runs the middlewares, then `answer` with the invocation as they left it. */
  run(middlewares: AppMiddleware[], answer: (invocation: InvocationContext) => Promise<unknown>): Promise<unknown> {
    const { context } = this;

    return this.addressing(() => runMiddlewares(middlewares, context, () => this.addressing(async () => {
      context.invocation = this.judgedInvocation();

      return answer(context.invocation);
    })));
  }

  /** The invocation once the middlewares had it: what they wrote in the state is judged, since that is where it entered. */
  private judgedInvocation(): InvocationContext {
    const { address, operation, state, invocation } = this.context;

    return { ...invocation, state: this.state.judge(state, address, operation, this.enteredState) };
  }

  /** A refusal names the operation it came from, before a middleware reads it as after. */
  private async addressing(step: () => Promise<unknown>): Promise<unknown> {
    try {
      return await step();
    } catch (error) {
      throw error instanceof FougereError ? error.at(this.context.address, this.context.operation) : error;
    }
  }
}
