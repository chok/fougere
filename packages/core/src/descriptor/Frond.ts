import { Key } from '../wire/Key.js';
import { lowerFirst, upperFirst, type SchemaView } from '@fougere/schema';
import { AppClass } from '../prefab/AppClass.js';
import type { EntityEntry } from './EntityEntry.js';
import { nameOf, type FrondDescriptor } from './FrondDescriptor.js';
import type { Fronds } from './Fronds.js';
import type { HandlerEntry } from './HandlerEntry.js';
import { PortCandidates } from './PortCandidates.js';
import type { ProviderEntry } from './ProviderEntry.js';
import type { Subject } from './Subject.js';

export interface Frond extends FrondDescriptor {}

/** A frond among those of its app: what it declares, the frond it extends and where it runs. */
export class Frond {
  readonly #fronds: Fronds;

  constructor(descriptor: FrondDescriptor, fronds: Fronds) {
    Object.assign(this, descriptor);
    this.#fronds = fronds;
  }

  get parent(): Frond | undefined {
    const parent =
      this.extends === undefined ? undefined : this.#fronds.named(this.extends);

    return parent === this ? undefined : parent;
  }

  get ancestors(): Frond[] {
    const ancestors: Frond[] = [];
    for (
      let parent = this.parent;
      parent && parent !== this && !ancestors.includes(parent);
      parent = parent.parent
    )
      ancestors.push(parent);

    return ancestors;
  }

  /** Where another process serves this frond, `undefined` when this one does. */
  get url(): string | undefined {
    return this.#fronds.urlOf(this.name);
  }

  isRemote(): boolean {
    return this.#fronds.isRemote(this.name);
  }

  /** Whether the frond was read from this project's sources, rather than written with `frond()`. */
  isScanned(): boolean {
    return this.source.path !== '';
  }

  isExtended(): boolean {
    return this.#fronds.some((frond) => frond.extends === this.name);
  }

  entity(name: string): EntityEntry | undefined {
    return this.entities.find((entity) => entity.name === name);
  }

  /** The name of each handler class, once however many surfaces it serves. */
  get handlerNames(): string[] {
    return [...new Set(this.handlers.map((handler) => handler.name))];
  }

  serves(address: string): boolean {
    return this.handlers.some((handler) => handler.address === address);
  }

  get classes(): Subject[] {
    return [...this.handlers, ...this.presenters, ...this.collectors, ...this.providers];
  }

  /** The one entity a class extending `Repository` keeps the rows of — `undefined` for an aggregate or any other class. */
  entityOf(entry: ConstructorParameters<typeof AppClass>[0]): SchemaView | undefined {
    const [kept, ...more] = new AppClass(entry).entities;
    if (!kept || more.length > 0) return undefined;

    return this.entity(lowerFirst(kept))?.entityClass;
  }

  surfaceNames(): string[] {
    const names = this.handlers
      .flatMap((handler) => this.surfacesOf(handler))
      .filter((surface) => surface !== undefined);

    return [...new Set(names)].sort();
  }

  /** The surfaces a handler answers on; `undefined` is the default surface. */
  surfacesOf(handler: HandlerEntry): (string | undefined)[] {
    if (handler.surface) return [handler.surface];

    const address = handler.address.toLowerCase();
    const declared = Object.entries(this.surfaces ?? {})
      .filter(([, addresses]) => addresses.some((one) => one.toLowerCase() === address))
      .map(([surface]) => surface)
      .filter((surface) => !this.hasHandlerOn(surface, handler.address))
      .sort();

    return [undefined, ...declared];
  }

  /** The providers a class of this frond can be handed: its own, then those of the fronds it extends. */
  get providersInScope(): ProviderEntry[] {
    return [this, ...this.ancestors].flatMap((frond) => frond.providers);
  }

  /** Whether an abstract class of its scope has this name. */
  declaresPort(name: string): boolean {
    return this.providersInScope.some(
      (provider) => provider.abstract && nameOf(provider) === name,
    );
  }

  /** What could answer each port here, `isAnswered` telling which class names are keys. */
  portCandidates(isRegistered: (name: string) => boolean): PortCandidates {
    const collectors = this.collectors.map((collector) =>
      this.realizing(collector, 'Collect', collector.typeName),
    );
    const presenters = this.presenters.map((presenter) =>
      this.realizing(presenter, 'Present', presenter.entityName),
    );

    return new PortCandidates(
      [...this.providers, ...collectors, ...presenters],
      isRegistered,
    );
  }

  /** The other fronds these dependencies call through a facade. */
  reachedBy(dependencies: readonly string[]): Frond[] {
    const reached = dependencies
      .map((dependency) => this.#fronds.servingFacade(dependency))
      .filter((frond) => frond !== undefined)
      .filter((frond) => frond.name !== this.name);

    return [...new Set(reached)];
  }

  /** The events its handlers announce with `Emit<T>`. */
  announcedEvents(): string[] {
    return this.eventsBehind((key) => key.emittedEvent());
  }

  /** The events its handlers announce with `Emit<T, A>`, waiting for the answers. */
  awaitedEvents(): string[] {
    return this.eventsBehind((key) => key.awaitedEvent());
  }

  /** The keys those answers are waited under, each as its handler writes it. */
  awaitKeys(): string[] {
    const keys = this.handlers
      .flatMap((handler) => handler.deps)
      .filter((key) => new Key(key).awaitedEvent() !== undefined);

    return [...new Set(keys)];
  }

  /** The events its handlers take, as `Event<T>`. */
  heardEvents(): string[] {
    const bindings = this.handlers
      .flatMap((handler) => [...handler.operations.values()])
      .flatMap((contract) => contract.binding ?? []);

    return [
      ...new Set(
        bindings.flatMap(({ source }) =>
          source.kind === 'event' ? [source.eventName] : [],
        ),
      ),
    ];
  }

  /** What its scope answers, by key, with the kind of thing answering. */
  registrations(): Map<string, string> {
    return new Map([
      ...this.providers.map((provider) => [provider.ctor.name, 'provider'] as const),
      ...this.presenters.map(
        (presenter) => [Key.present(presenter.entityName), 'presenter'] as const,
      ),
      ...this.collectors.map(
        (collector) => [Key.collect(collector.typeName), 'collector'] as const,
      ),
      ...this.entities.flatMap(
        ({ name }) =>
          [
            [Key.storage(name), 'storage'],
            [Key.repository(name), 'repository'],
          ] as const,
      ),
    ]);
  }

  /** The same frond extending `parent`: it serves its parent's handlers with its own. */
  extending(parent: Frond): FrondDescriptor {
    return {
      ...this,
      extends: parent.name,
      handlers: [...parent.handlers, ...this.handlers],
    };
  }

  private realizing(
    { ctor, asks, deps, filePath }: Subject,
    port: string,
    subject: string,
  ): ProviderEntry {
    return {
      ctor,
      asks,
      deps,
      filePath,
      name: ctor.name,
      implements: [Key.join(port, upperFirst(subject))],
    };
  }

  private hasHandlerOn(surface: string, address: string): boolean {
    return this.handlers.some(
      (handler) => handler.address === address && handler.surface === surface,
    );
  }

  private eventsBehind(eventOf: (key: Key) => string | undefined): string[] {
    const events = this.handlers
      .flatMap((handler) => handler.deps)
      .map((key) => eventOf(new Key(key)))
      .filter((event) => event !== undefined);

    return [...new Set(events)];
  }
}
