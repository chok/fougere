import { Logger } from '../builtin/Logger.js';
import type { Container } from '@fougere/container';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import type { OperationContext } from '../wire/OperationContext.js';
import type { ArgumentResolver } from './ArgumentResolver.js';
import type { Facade } from './Facade.js';
import { EventView } from './EventView.js';
import { InputView } from './InputView.js';
import { OutputView } from './OutputView.js';
import { UndeclaredAnswer } from './UndeclaredAnswer.js';

type Instance = Record<string, (...args: unknown[]) => unknown>;

/** One operation of a facade, with all that does not change from one call to the next. */
export class ServedOperation {
  readonly input: InputView;

  readonly output: OutputView;

  /** What a call says of it to the middlewares. */
  readonly reached: Omit<OperationContext, 'args' | 'state' | 'invocation'>;

  /** Judges what it answers when nothing states it. */
  readonly undeclaredAnswer: UndeclaredAnswer | undefined;

  private instance: Instance | undefined;

  constructor(
    readonly contract: EffectiveOperation,
    readonly facade: Facade,
    readonly args: ArgumentResolver,
    private readonly scope: Container,
    private readonly implementationKey: string,
  ) {
    this.input = this.inputView();
    this.output = new OutputView(contract.output?.getFields?.() ?? {}, contract.outputClosed);
    this.undeclaredAnswer = this.createUndeclaredAnswer();
    this.reached = {
      address: contract.handler.address,
      frond: facade.frond,
      handler: contract.implementation.className,
      operation: contract.name,
      kind: contract.kind,
    };
  }

  /** The name a log line written during the call carries. */
  get label(): string {
    const { className, method } = this.contract.implementation;

    return `${this.facade.frond}:${className}.${method}`;
  }

  /** A listener reads an event its sender may have changed since. */
  private inputView(): InputView {
    const { input, binding, handler, name } = this.contract;
    const heard = binding.map(({ source }) => (source.kind === 'event' ? source.eventName : undefined)).find((event) => event !== undefined);

    return heard && input
      ? new EventView(input, `${heard} → ${handler.address}.${name}`, new Logger(this.facade.frond))
      : new InputView(input);
  }

  private createUndeclaredAnswer(): UndeclaredAnswer | undefined {
    const { hiding } = this.facade;
    const { signature, handler } = this.contract;
    if (!hiding || !signature || signature.returnType) return undefined;

    return new UndeclaredAnswer(`${handler.className}.${this.contract.name}`, this.output.fields, hiding);
  }

  /** Runs the handler's method. */
  call(args: readonly unknown[]): unknown {
    this.instance ??= this.scope.resolve<Instance>(this.implementationKey);

    return this.instance[this.contract.implementation.method]!(...args);
  }
}
