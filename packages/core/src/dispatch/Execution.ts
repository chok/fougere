import type { InvocationContext } from '../wire/InvocationContext.js';
import { Page } from '../wire/Page.js';
import type { ServedOperation } from './ServedOperation.js';

/** One call of an operation in the process that answers it, from the invocation it is handed to what its caller reads back. */
export class Execution {
  constructor(private readonly operation: ServedOperation, private readonly invocation: InvocationContext) {}

  /** Runs the call as the operation a log line written inside it names. */
  run(): Promise<unknown> {
    const { facade, label } = this.operation;

    return facade.enterOperation(label, () => this.answer());
  }

  private async answer(): Promise<unknown> {
    const invocation = this.validate();
    const args = await this.bind(invocation);
    const answer = await this.invoke(args);
    const completed = await this.complete(answer, invocation);

    return this.respond(completed);
  }

  private validate(): InvocationContext {
    return this.isWrittenByCode() ? this.invocation : this.operation.input.judge(this.invocation);
  }

  /** Finds the value of each argument of the handler: in the request, or through a port such as `Collect<User>`. */
  private bind(invocation: InvocationContext): Promise<unknown[]> | unknown[] {
    const { args, contract } = this.operation;
    if (this.isWrittenByCode()) return args.given(contract.binding, contract.input, invocation);

    return args.resolve(contract.binding, invocation, contract.output);
  }

  private async invoke(args: readonly unknown[]): Promise<unknown> {
    const answer = await this.operation.call(args);
    this.operation.undeclaredAnswer?.judge(answer);

    return this.operation.contract.cardinality === 'page' && Array.isArray(answer) ? Page.of(answer) : answer;
  }

  /** Adds what the handler left out, such as the fields of a `Present<Post>`; code calling a facade does not ask for them. */
  private complete(answer: unknown, invocation: InvocationContext): unknown {
    const { facade: { presentation }, args, contract, output } = this.operation;
    if (!presentation || output.closed || this.isWrittenByCode()) return answer;

    return presentation.present(answer, invocation, args, contract);
  }

  /** The answer as its caller reads it: only the fields it may see, each in the form it leaves in. */
  private respond(answer: unknown): unknown {
    return this.operation.output.encode(answer, this.operation.contract.cardinality);
  }

  /** Code calling a facade hands the handler's own arguments; a request hands its parts. */
  private isWrittenByCode(): boolean {
    return this.invocation.args !== undefined;
  }
}
