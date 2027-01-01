import { BootError } from '../BootError.js';
import type { Container } from '@fougere/container';
import { upperFirst } from '@fougere/schema';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import { AppClass } from '../prefab/AppClass.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationsMap } from '../wire/OperationsMap.js';
import { ArgumentResolver } from './ArgumentResolver.js';
import { Execution } from './Execution.js';
import type { Facade } from './Facade.js';
import { OperationCall } from './OperationCall.js';
import { ServedOperation } from './ServedOperation.js';

/** The operations one handler serves at its address. */
export class HandlerFacade {
  readonly contracts: OperationsMap;

  private readonly operations: ReadonlyMap<string, ServedOperation>;

  private readonly registered = new Set<string>();

  constructor(
    private readonly handler: HandlerEntry,
    private readonly scope: Container,
    private readonly facade: Facade,
  ) {
    this.contracts = new Map(facade.operations);
    handler.operations = this.contracts;
    this.register(handler.name, handler);

    const args = new ArgumentResolver(scope, facade.entities);
    this.operations = new Map(
      [...facade.operations].map(
        ([name, operation]) =>
          [
            name,
            new ServedOperation(
              operation,
              facade,
              args,
              scope,
              this.implementationKeyOf(operation),
            ),
          ] as const,
      ),
    );
  }

  get effectiveOperations(): Map<string, EffectiveOperation> {
    return this.facade.operations;
  }

  async execute(name: string, sent?: Partial<InvocationContext>): Promise<unknown> {
    const operation = this.operations.get(name);
    if (!operation) {
      throw new Error(
        `${this.handler.address} serves no operation '${name}'. ` +
          `It serves ${[...this.operations.keys()].join(', ')}.`,
      );
    }

    return OperationCall.receive(operation.reached, sent, this.facade.state).run(
      this.facade.middlewares(),
      (invocation) => new Execution(operation, invocation).run(),
    );
  }

  /** The key the class running an operation answers under, registered when it is not the handler itself. */
  private implementationKeyOf(operation: EffectiveOperation): string {
    if (this.isImplementedBy(this.handler, operation)) return this.handler.name;

    const key = `${this.handler.name}:implementation:${operation.implementation.className}`;
    const implementation = this.implementationOf(operation);
    if (!this.registered.has(key)) this.register(key, implementation);

    return key;
  }

  private implementationOf(operation: EffectiveOperation): HandlerEntry {
    const [implementation, ...others] = this.facade.handlers.filter((handler) =>
      this.isImplementedBy(handler, operation),
    );
    if (implementation && others.length === 0) return implementation;

    throw new Error(
      `EffectiveOperation '${operation.id}' names ${operation.implementation.className}.${operation.implementation.method}, ` +
        `but boot found ${implementation ? others.length + 1 : 0} matching handlers.`,
    );
  }

  private isImplementedBy(
    handler: HandlerEntry,
    { implementation }: EffectiveOperation,
  ): boolean {
    return (
      implementation.className === handler.ctor.name &&
      implementation.address === handler.address &&
      implementation.filePath === handler.filePath
    );
  }

  private register(key: string, handler: HandlerEntry): void {
    this.refuseStorageless(handler);
    const deps =
      handler.deps.length > 0
        ? this.facade.ownLoggers.depsOf(handler.ctor.name, handler.deps)
        : [];

    this.scope.register(key, handler.ctor, { deps, lifetime: 'singleton' });
    this.registered.add(key);
  }

  private refuseStorageless(handler: HandlerEntry): void {
    const { ctor, deps } = handler;
    const handlerClass = new AppClass({ ctor, deps });
    if (!handlerClass.isRepository() || handlerClass.storages.length > 0) return;

    throw new BootError({
      code: 'repository-without-storage',
      subject: handler.ctor.name,
      message:
        `${handler.ctor.name} extends Repository, and its constructor asks for no storage: TypeScript erases its type argument. ` +
        `A frond written by hand states it — { ctor: ${handler.ctor.name}, deps: ['Storage<${upperFirst(handler.address)}>'] }.`,
      filePath: handler.filePath,
    });
  }
}
