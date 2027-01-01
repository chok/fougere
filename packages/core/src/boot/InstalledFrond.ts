import { Key } from '../wire/Key.js';
import type { Container } from '@fougere/container';
import type { Logger } from '../builtin/Logger.js';
import { OwnLoggers } from '../builtin/OwnLoggers.js';
import type { Frond } from '../descriptor/Frond.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { Subject } from '../descriptor/Subject.js';
import type { DoorAround } from '../entry/door.js';
import { AppClass } from '../prefab/AppClass.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import { AggregateOwners } from './AggregateOwners.js';
import type { Assembly } from './Assembly.js';
import { CallStep } from './CallStep.js';
import { DoorStep } from './DoorStep.js';
import { FrondFacades } from './FrondFacades.js';
import { FrondPorts } from './FrondPorts.js';
import { FrondStorages } from './FrondStorages.js';

/** A frond mounted in this process: the scope its classes are built in, and what stands around them. */
export class InstalledFrond {
  readonly scope: Container;

  readonly log: Logger;

  readonly ownLoggers: OwnLoggers;

  readonly storages: FrondStorages;

  readonly ports: FrondPorts;

  private readonly facades: FrondFacades;

  private readonly owners: AggregateOwners;

  private readonly parent: InstalledFrond | undefined;

  private middlewares: AppMiddleware[] = [];

  private doorMiddlewares: DoorAround[] = [];

  constructor(
    readonly frond: Frond,
    readonly assembly: Assembly,
  ) {
    const { container, installed, log } = assembly;

    this.parent = installed.get(frond.extends ?? '');
    this.scope = this.createScope();
    this.log = log.child(frond.name);
    this.scope.registerValue(
      'Logger',
      container.resolve<Logger>('Logger').child(frond.name),
    );
    this.ownLoggers = new OwnLoggers(
      this.scope,
      frond.portCandidates((name) => name === 'Logger').has('Logger'),
    );
    this.owners = new AggregateOwners(frond, assembly.findings);
    this.storages = new FrondStorages(this, this.owners);
    this.ports = new FrondPorts(this, this.parent?.ports);
    this.facades = new FrondFacades(this);
  }

  async install(): Promise<void> {
    await this.storages.registerReads();
    this.refuseMisdeclared();
    this.registerSteps();
    this.assembly.modules.prepare(this);
    this.ports.register();
    this.storages.register();
    this.assembly.modules.provide(this);
    this.registerMiddlewares();
    this.facades.register();
    this.open();
  }

  /** Registers a class under a key, its `Logger` named after it. */
  registerClass(
    key: string,
    { ctor, deps }: Pick<Subject, 'ctor' | 'deps'>,
    name = key,
  ): void {
    this.scope.register(key, ctor, {
      deps: this.ownLoggers.depsOf(name, deps),
      ...new AppClass({ ctor }).lifetime,
    });
  }

  private createScope(): Container {
    const { container } = this.assembly;
    if (!this.frond.extends) return container.createScope();

    return container.resolve<Container>(`frond:${this.frond.extends}`).extend();
  }

  private refuseMisdeclared(): void {
    const { entityByName, modules } = this.assembly;

    this.owners.refuseSharedNames();
    this.refuseUntypedParameters();
    this.owners.refuseStorageReached(
      (entity) => entityByName.has(entity) && !modules.holds(entity),
    );
  }

  /** A constructor that takes more arguments than its `deps` name. */
  private refuseUntypedParameters(): void {
    for (const { ctor, deps, filePath } of this.frond.classes) {
      if (ctor.length <= deps.length) continue;
      this.assembly.findings.push({
        severity: 'blocking',
        code: 'constructor-arity',
        filePath,
        frond: this.frond.name,
        subject: ctor.name,
        message:
          `${ctor.name}'s constructor takes ${ctor.length} parameter(s), but only ${deps.length} ` +
          `${deps.length === 1 ? 'is' : 'are'} typed (${deps.join(', ') || 'none'}). Type each parameter, ` +
          'or the others receive undefined.',
      });
    }
  }

  /** What core answers under the keys a wrapper stands in front of: `Dispatcher`, and each door's port. */
  private registerSteps(): void {
    for (const step of [CallStep.DISPATCHER, ...DoorStep.all()]) {
      this.registerCoreAnswer(step.port, step.rest, step.innermost);
      for (const handler of this.frond.handlerNames)
        this.scope.registerValue(Key.join(step.port, handler), step.rest);
    }
  }

  /** Puts what core answers under a key the frond does not choose — or refuses a class of the frond taking it. */
  private registerCoreAnswer(key: string, answer: unknown, says: string): void {
    const taking = this.frond.providers.findLast((provider) => nameOf(provider) === key);
    if (!taking) {
      this.scope.registerValue(key, answer);

      return;
    }

    this.assembly.findings.push({
      severity: 'blocking',
      code: 'port-key-taken',
      frond: this.frond.name,
      subject: key,
      filePath: taking.filePath,
      message: `${key} answers ${says} in every frond, so no class of the frond may be called that. Rename the class.`,
    });
  }

  /** What stands around the calls and the requests of this frond, its parent's first. */
  private registerMiddlewares(): void {
    const { dispatch, plugged, findings, doorMiddlewaresAt } = this.assembly;
    const addresses = new Set(this.frond.handlers.map((handler) => handler.address));
    const calls = CallStep.DISPATCHER.standing(this.frond, plugged).map(
      ({ key, at }) => ({ at, around: CallStep.DISPATCHER.middleware(this.scope, key) }),
    );
    const doors = DoorStep.all().flatMap((step) =>
      step.wrappersOf(this.frond, this.scope, plugged, findings),
    );
    const inheritedDoors = this.parent?.doorMiddlewares ?? [];

    this.middlewares = [
      ...(this.parent?.middlewares ?? []),
      ...calls.filter((call) => !call.at).map((call) => call.around),
    ];
    this.doorMiddlewares = [...inheritedDoors, ...doors.filter((door) => !door.at)];

    for (const middleware of this.middlewares)
      for (const address of addresses) dispatch.use(middleware, address);
    for (const { at, around } of calls)
      for (const address of at ?? []) dispatch.use(around, address);
    for (const address of addresses) {
      doorMiddlewaresAt.set(address, [
        ...inheritedDoors,
        ...doors.filter((door) => !door.at || door.at.has(address)),
      ]);
    }
  }

  /** From here the app and the fronds extending this one reach its scope. */
  private open(): void {
    const { name, entities, handlers, seeds } = this.frond;

    this.assembly.container.registerValue(`frond:${name}`, this.scope);
    this.assembly.installed.set(name, this);
    this.log.info(
      `registered — ${entities.length} entities, ${handlers.length} handlers, ${seeds.length} seeds`,
    );
  }

  sayRegistered(kind: string, names: readonly string[]): void {
    if (names.length > 0)
      this.log.debug(`${names.length} ${kind}(s): ${names.join(', ')}`);
  }
}
