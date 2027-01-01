import { FougereError } from '@fougere/error';
import type { DispatchPort } from '../dispatch/DispatchPort.js';
import type { Received } from '../dispatch/Received.js';
import { refuseInTransaction } from '../slots.js';
import { behaviourIn } from '../wire/behaviourIn.js';
import { Call } from '../wire/Call.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import { RouteAddress } from '../wire/RouteAddress.js';

type Operation = (...args: any[]) => unknown;

/** The operations of one address as functions, those named or, with no name known yet, any one asked for. */
export class OperationCalls {
  constructor(
    private readonly dispatcher: DispatchPort,
    private readonly address: string,
    private readonly names?: Iterable<string>,
    private readonly surface?: string,
    private readonly received?: Received,
  ) {}

  /** As code calls them: each takes the handler's own arguments. */
  byArguments(): Record<string, Operation> {
    return this.each((name) => async (...args: unknown[]) => {
      this.refuseBehaviour(name, args);

      return this.send(name, { args: OperationCalls.withoutTrailingAbsence(args) });
    });
  }

  /** As a door calls them: each takes the invocation it received. */
  byInvocation(): Record<string, Operation> {
    return this.each(
      (name) => (invocation?: Partial<InvocationContext>) => this.send(name, invocation),
    );
  }

  private each(operation: (name: string) => Operation): Record<string, Operation> {
    return this.names
      ? Object.fromEntries([...this.names].map((name) => [name, operation(name)]))
      : OperationCalls.askedByName(operation);
  }

  private async send(
    operation: string,
    invocation?: Partial<InvocationContext>,
  ): Promise<unknown> {
    const { address, surface } = this;
    refuseInTransaction(`${address}.${operation} is called`);
    const route = new RouteAddress({
      address,
      operation,
      ...(surface !== undefined ? { surface } : {}),
    });
    const answer = await this.dispatcher.dispatch(new Call(route, invocation));

    return this.received ? this.received(operation, answer) : answer;
  }

  private refuseBehaviour(operation: string, args: readonly unknown[]): void {
    for (const [index, argument] of args.entries()) {
      const path = behaviourIn(argument);
      if (!path) continue;

      const where = path.length > 0 ? ` at '${path.join('.')}'` : '';
      throw new FougereError(
        `${this.address}.${operation}: argument ${index + 1} carries behaviour${where} — only data crosses a frond.`,
      );
    }
  }

  private static askedByName(
    operation: (name: string) => Operation,
  ): Record<string, Operation> {
    const isOperationName = (name: string | symbol): name is string =>
      typeof name === 'string' &&
      name !== 'then' &&
      name !== 'toJSON' &&
      !Object.hasOwn(Object.prototype, name);

    return new Proxy(
      {},
      {
        get: (_target, name) => (isOperationName(name) ? operation(name) : undefined),
        has: (_target, name) => isOperationName(name),
        getOwnPropertyDescriptor: (_target, name) =>
          isOperationName(name)
            ? {
                value: operation(name),
                writable: false,
                enumerable: true,
                configurable: true,
              }
            : undefined,
      },
    );
  }

  private static withoutTrailingAbsence(args: unknown[]): unknown[] {
    return args.slice(0, args.findLastIndex((argument) => argument !== undefined) + 1);
  }
}
