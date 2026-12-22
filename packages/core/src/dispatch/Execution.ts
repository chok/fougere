import { runMiddlewares } from '../wire/AppMiddleware.js';
import { FougereError } from '../wire/FougereError.js';
import { Invocation } from '../wire/Invocation.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationContext } from '../wire/OperationContext.js';
import { Page } from '../wire/Page.js';
import type { ServedOperation } from './ServedOperation.js';

/** One call of an operation, from what its caller sent to what it reads back. */
export class Execution {
  private readonly context: OperationContext;

  private readonly enteredState: Record<string, unknown>;

  private constructor(private readonly operation: ServedOperation, private invocation: InvocationContext) {
    this.context = operation.contextOf(invocation);
    this.enteredState = { ...invocation.state };
  }

  /** Takes the call in; the process that sent it has already judged its state. */
  static receive(operation: ServedOperation, sent?: Partial<InvocationContext>): Execution {
    const received = Invocation.from(sent);
    const state = received.fromAnotherProcess
      ? { ...received.state }
      : operation.facade.state.judge(received.state, operation.address, operation.name);

    return new Execution(operation, received.withState(state));
  }

  /** Runs the middlewares, and the call inside them. */
  run(): Promise<unknown> {
    const { facade, label } = this.operation;
    const answer = () => this.addressing(() => facade.enterOperation(label, () => this.answer()));

    return this.addressing(() => runMiddlewares(facade.middlewares(), this.context, answer));
  }

  private async answer(): Promise<unknown> {
    this.validate();
    const args = await this.bind();
    const answer = await this.invoke(args);
    const completed = await this.complete(answer);

    return this.respond(completed);
  }

  /** Validates the state the middlewares wrote, then the input. */
  private validate(): void {
    const { facade, address, name, input } = this.operation;
    const state = facade.state.judge(this.context.state, address, name, this.enteredState);
    const invocation = { ...this.invocation, state };

    this.invocation = this.isWrittenByCode() ? invocation : input.judge(invocation);
    this.context.invocation = this.invocation;
  }

  /** Finds the value of each argument of the handler: in the request, or through a port such as `Collect<User>`. */
  private bind(): Promise<unknown[]> | unknown[] {
    const { args, contract } = this.operation;
    if (this.isWrittenByCode()) return args.given(contract.binding, contract.input, this.invocation);

    return args.resolve(contract.binding, this.invocation, contract.output);
  }

  private async invoke(args: readonly unknown[]): Promise<unknown> {
    const answer = await this.operation.call(args);
    this.operation.unstated?.judge(answer);

    return this.operation.contract.cardinality === 'page' && Array.isArray(answer) ? Page.of(answer) : answer;
  }

  /** Adds what the handler left out, such as the fields of a `Present<Post>`; code calling a facade does not ask for them. */
  private complete(answer: unknown): unknown {
    const { facade: { presentation }, args, contract, output } = this.operation;
    if (!presentation || output.closed || this.isWrittenByCode()) return answer;

    return presentation.present(answer, this.invocation, args, contract);
  }

  /** The answer as its caller reads it: only the fields it may see, each in the form it leaves in. */
  private respond(answer: unknown): unknown {
    return this.operation.output.encode(answer, this.operation.contract.cardinality);
  }

  /** Code calling a facade hands the handler's own arguments; a request hands its parts. */
  private isWrittenByCode(): boolean {
    return this.invocation.args !== undefined;
  }

  /** A refusal names the operation it came from, before a middleware reads it as after. */
  private async addressing(step: () => Promise<unknown>): Promise<unknown> {
    try {
      return await step();
    } catch (error) {
      throw error instanceof FougereError ? error.at(this.operation.address, this.operation.name) : error;
    }
  }
}
