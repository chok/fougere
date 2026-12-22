import type { Container } from '@fougere/container';
import type { Logger } from '../builtin/Logger.js';
import { ownLoggers, type OwnLogger } from '../builtin/OwnLoggers.js';
import { basesOf } from '../descriptor/bases.js';
import type { Frond } from '../descriptor/Frond.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { Subject } from '../descriptor/Subject.js';
import type { DoorAround } from '../entry/door.js';
import { lifetimeOf } from '../lifetime.js';
import { envKeyOf } from '../module/value/Env.js';
import { refuseValuesAsRows } from '../module/value/refusals.js';
import { collectedKeyOf } from '../prefab/collector.js';
import { presenterKeyOf } from '../prefab/presenter.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import { AggregateOwners } from './AggregateOwners.js';
import { refuseArityDrift } from './arity.js';
import type { Assembly } from './Assembly.js';
import { aroundCalls, DISPATCH } from './calls.js';
import { doorPorts, reserving, standingAtDoors } from './doors.js';
import { FrondFacades } from './FrondFacades.js';
import { FrondStorages } from './FrondStorages.js';
import { registerProviders } from './providers.js';

/** A frond mounted in this process: the scope its classes are built in, and what stands around them. */
export class InstalledFrond {
  readonly scope: Container;

  readonly log: Logger;

  readonly ownLogger: OwnLogger;

  readonly storages: FrondStorages;

  /** What wraps each host port, its parent's links first. */
  hostPorts: ReadonlyMap<string, ProviderEntry[]> = new Map();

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
    this.ownLogger = ownLoggers(this.scope, basesOf(frond.providers, (base) => base === 'Logger').has('Logger'));
    this.owners = new AggregateOwners(frond, assembly.refused);
    this.storages = new FrondStorages(this, this.owners);
    this.facades = new FrondFacades(this);
  }

  async install(): Promise<void> {
    await this.storages.registerReads();
    this.refuseMisdeclared();
    this.registerSteps();
    this.registerValues();
    this.registerCollectors();
    this.registerPresenters();
    this.registerProviders();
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
    const reserve = reserving(this.frond, this.scope, this.assembly.refused);
    for (const step of [DISPATCH, ...doorPorts().map((door) => door.step)]) step.register(this.frond, this.scope, reserve);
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

  private registerProviders(): void {
    const declared = registerProviders(this);
    const inherited = this.parent?.hostPorts ?? new Map<string, ProviderEntry[]>();
    const ports = new Set([...declared.keys(), ...inherited.keys()]);

    this.hostPorts = new Map([...ports].map((port) => [port, [...inherited.get(port) ?? [], ...declared.get(port) ?? []]] as const));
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
    const { use, plugged, refused, doorMiddlewaresAt } = this.assembly;
    const addresses = new Set(this.frond.handlers.map((handler) => handler.address));
    const calls = DISPATCH.standing(this.frond, plugged).map(({ key, at }) => ({ at, around: aroundCalls(this.scope, key) }));
    const doors = standingAtDoors(this.frond, this.scope, plugged, refused);
    const inheritedDoors = this.parent?.doorMiddlewares ?? [];

    this.middlewares = [...this.parent?.middlewares ?? [], ...calls.filter((call) => !call.at).map((call) => call.around)];
    this.doorMiddlewares = [...inheritedDoors, ...doors.filter((door) => !door.at)];

    for (const middleware of this.middlewares) for (const address of addresses) use(middleware, address);
    for (const { at, around } of calls) for (const address of at ?? []) use(around, address);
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
