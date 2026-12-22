import type { Container } from '@fougere/container';
import type { Logger } from '../builtin/Logger.js';
import { ownLoggers, type OwnLogger } from '../builtin/OwnLoggers.js';
import type { Frond } from '../descriptor/Frond.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { Subject } from '../descriptor/Subject.js';
import type { DoorAround } from '../entry/door.js';
import { lifetimeOf } from '../lifetime.js';
import { envKeyOf } from '../module/value/Env.js';
import { refuseValuesAsRows } from '../module/value/refusals.js';
import { collectedKeyOf } from '../prefab/collector.js';
import { presenterKeyOf } from '../prefab/presenter.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import { subjectKeyOf } from '../wire/SubjectKey.js';
import { AggregateOwners } from './AggregateOwners.js';
import { refuseArityDrift } from './arity.js';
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

  readonly ownLogger: OwnLogger;

  readonly storages: FrondStorages;

  readonly ports: FrondPorts;

  private readonly facades: FrondFacades;

  private readonly owners: AggregateOwners;

  private readonly parent: InstalledFrond | undefined;

  private middlewares: AppMiddleware[] = [];

  private doorMiddlewares: DoorAround[] = [];

  constructor(readonly frond: Frond, readonly assembly: Assembly) {
    const { container, installed, log } = assembly;

    this.parent = installed.get(frond.extends ?? '');
    this.scope = this.createScope();
    this.log = log.child(frond.name);
    this.scope.registerValue('Logger', container.resolve<Logger>('Logger').child(frond.name));
    this.ownLogger = ownLoggers(this.scope, frond.portCandidates((name) => name === 'Logger').has('Logger'));
    this.owners = new AggregateOwners(frond, assembly.refused);
    this.storages = new FrondStorages(this, this.owners);
    this.ports = new FrondPorts(this, this.parent?.ports);
    this.facades = new FrondFacades(this);
  }

  async install(): Promise<void> {
    await this.storages.registerReads();
    this.refuseMisdeclared();
    this.registerSteps();
    this.registerValues();
    this.registerCollectors();
    this.registerPresenters();
    this.ports.register();
    this.storages.register();
    this.storages.registerFrames();
    this.exposePresenters();
    this.registerMiddlewares();
    this.facades.register();
    this.open();
  }

  /** Registers a class under a key, its `Logger` named after it. */
  registerClass(key: string, { ctor, deps }: Pick<Subject, 'ctor' | 'deps'>, name = key): void {
    this.scope.register(key, ctor, { deps: this.ownLogger(name, deps), ...lifetimeOf(ctor) });
  }

  /** Whether the entity is held as one value rather than as rows. */
  isValue(entity: string): boolean {
    return this.assembly.options.values?.sourceOf(entity) !== undefined;
  }

  private createScope(): Container {
    const { container } = this.assembly;
    if (!this.frond.extends) return container.createScope();

    return container.resolve<Container>(`frond:${this.frond.extends}`).extend();
  }

  private refuseMisdeclared(): void {
    const { entityByName, refused } = this.assembly;
    const isValue = (entity: string) => this.isValue(entity);

    this.owners.refuseSharedNames();
    refuseArityDrift(this.frond, refused);
    this.owners.refuseStorageReached((entity) => entityByName.has(entity) && !isValue(entity));
    refuseValuesAsRows(this.frond, isValue, new Set(entityByName.keys()), refused);
  }

  /** What core answers under the keys a link stands in front of: `Dispatcher`, and each door's port. */
  private registerSteps(): void {
    for (const step of [CallStep.DISPATCHER, ...DoorStep.all()]) {
      this.registerCoreAnswer(step.port, step.rest, step.innermost);
      for (const handler of this.frond.handlerNames) this.scope.registerValue(subjectKeyOf(step.port, handler), step.rest);
    }
  }

  /** Puts what core answers under a key the frond does not choose — or refuses a class of the frond taking it. */
  private registerCoreAnswer(key: string, answer: unknown, says: string): void {
    const taking = this.frond.providers.findLast((provider) => nameOf(provider) === key);
    if (!taking) {
      this.scope.registerValue(key, answer);

      return;
    }

    this.assembly.refused.push({
      severity: 'blocking',
      code: 'port-key-taken',
      frond: this.frond.name,
      subject: key,
      filePath: taking.filePath,
      message: `${key} answers ${says} in every frond, so no class of the frond may be called that. Rename the class.`,
    });
  }

  private registerValues(): void {
    const { values } = this.assembly.options;
    if (!values) return;

    for (const { name, entityClass } of this.frond.entities.filter((entity) => this.isValue(entity.name))) {
      this.scope.registerValue(envKeyOf(entityClass.name), { read: () => values.read(name, entityClass) });
    }
  }

  /** Each collector under its own name; its port is bound with the providers. */
  private registerCollectors(): void {
    const { collectors } = this.frond;
    const collected = new Map(collectors.map(({ typeName, extends: extended }) => [typeName, extended?.[1]] as const));

    for (const [typeName, subject] of collected) if (subject) this.scope.registerValue(collectedKeyOf(typeName), subject);
    for (const collector of collectors) this.registerClass(collector.ctor.name, collector);
    this.sayRegistered('collector', collectors.map((collector) => collector.typeName));
  }

  /** Each presenter under its own name; its port is bound with the providers. */
  private registerPresenters(): void {
    const { presenters } = this.frond;

    for (const presenter of presenters) this.registerClass(presenter.ctor.name, presenter);
    this.sayRegistered('presenter', presenters.map((presenter) => presenter.entityName));
  }

  /** Each entity's presenter chain in the app's container, resolved on first access. */
  private exposePresenters(): void {
    const { container } = this.assembly;

    for (const { name } of this.frond.entities) {
      if (!this.frond.presenters.some((presenter) => presenter.entityName === name)) continue;

      const key = presenterKeyOf(name);
      let presenter: Record<PropertyKey, unknown> | undefined;
      container.registerValue(key, new Proxy({}, {
        get: (_, member) => (presenter ??= this.scope.resolve<Record<PropertyKey, unknown>>(key))[member],
      }));
    }
  }

  /** What stands around the calls and the requests of this frond, its parent's first. */
  private registerMiddlewares(): void {
    const { dispatch, plugged, refused, doorMiddlewaresAt } = this.assembly;
    const addresses = new Set(this.frond.handlers.map((handler) => handler.address));
    const calls = CallStep.DISPATCHER.standing(this.frond, plugged)
      .map(({ key, at }) => ({ at, around: CallStep.DISPATCHER.middleware(this.scope, key) }));
    const doors = DoorStep.all().flatMap((step) => step.linksOf(this.frond, this.scope, plugged, refused));
    const inheritedDoors = this.parent?.doorMiddlewares ?? [];

    this.middlewares = [...this.parent?.middlewares ?? [], ...calls.filter((call) => !call.at).map((call) => call.around)];
    this.doorMiddlewares = [...inheritedDoors, ...doors.filter((door) => !door.at)];

    for (const middleware of this.middlewares) for (const address of addresses) dispatch.use(middleware, address);
    for (const { at, around } of calls) for (const address of at ?? []) dispatch.use(around, address);
    for (const address of addresses) {
      doorMiddlewaresAt.set(address, [...inheritedDoors, ...doors.filter((door) => !door.at || door.at.has(address))]);
    }
  }

  /** From here the app and the fronds extending this one reach its scope. */
  private open(): void {
    const { name, entities, handlers, seeds } = this.frond;

    this.assembly.container.registerValue(`frond:${name}`, this.scope);
    this.assembly.installed.set(name, this);
    this.log.info(`registered — ${entities.length} entities, ${handlers.length} handlers, ${seeds.length} seeds`);
  }

  private sayRegistered(kind: string, names: readonly string[]): void {
    if (names.length > 0) this.log.debug(`${names.length} ${kind}(s): ${names.join(', ')}`);
  }
}
