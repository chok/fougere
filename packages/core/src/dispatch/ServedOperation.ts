import type { Container } from '@fougere/container';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationContext } from '../wire/OperationContext.js';
import type { ArgumentResolver } from './ArgumentResolver.js';
import type { Facade } from './Facade.js';
import { InputView } from './InputView.js';
import { OutputView } from './OutputView.js';

type Instance = Record<string, (...args: unknown[]) => unknown>;

/** One operation of a facade, with all that does not change from one call to the next. */
export class ServedOperation {
  readonly input: InputView;

  readonly output: OutputView;

  private instance: Instance | undefined;

  constructor(
    readonly contract: EffectiveOperation,
    readonly facade: Facade,
    readonly args: ArgumentResolver,
    private readonly scope: Container,
    private readonly implementationKey: string,
  ) {
    this.input = new InputView(contract.input);
    this.output = new OutputView(contract.output?.getFields?.() ?? {}, contract.outputClosed);
  }

  get address(): string {
    return this.contract.handler.address;
  }

  get name(): string {
    return this.contract.name;
  }

  /** The name a log line written during the call carries. */
  get label(): string {
    const { className, method } = this.contract.implementation;

    return `${this.facade.frond}:${className}.${method}`;
  }

  contextOf(invocation: InvocationContext): OperationContext {
    return {
      address: this.address,
      frond: this.facade.frond,
      handler: this.contract.implementation.className,
      operation: this.name,
      kind: this.contract.kind,
      args: [],
      state: invocation.state,
      invocation,
    };
  }

  /** Runs the handler's method. */
  call(args: readonly unknown[]): unknown {
    this.instance ??= this.scope.resolve<Instance>(this.implementationKey);

    return this.instance[this.contract.implementation.method]!(...args);
  }
}
