import { Key } from '../wire/Key.js';
import type { SchemaView } from '@fougere/schema';
import type { DeclaredError } from '../wire/OperationRefusals.js';
import { Collectors } from './Collectors.js';
import type { EntityEntry } from './EntityEntry.js';
import { Frond } from './Frond.js';
import type { FrondDescriptor } from './FrondDescriptor.js';
import { SharedTables } from './SharedTables.js';

/** The fronds of an app, and where each of them runs. */
export class Fronds extends Array<Frond> {
  #urls: Readonly<Record<string, string>> = {};

  #facades: Map<string, Frond> | undefined;

  static override get [Symbol.species](): ArrayConstructor {
    return Array;
  }

  /** The only way in — `Array.of` is taken. */
  static list(
    descriptors: readonly FrondDescriptor[],
    urls: Readonly<Record<string, string>> = {},
  ): Fronds {
    const fronds = new Fronds();
    fronds.#urls = urls;
    for (const descriptor of descriptors) fronds.push(new Frond(descriptor, fronds));

    return fronds;
  }

  /** The same, each frond with its own copy of its handlers: a boot writes on them. */
  static copy(descriptors: readonly FrondDescriptor[]): Fronds {
    return Fronds.list(
      descriptors.map((descriptor) => ({
        ...descriptor,
        handlers: descriptor.handlers.map((handler) => ({ ...handler })),
      })),
    );
  }

  named(name: string): Frond | undefined {
    return this.find((frond) => frond.name === name);
  }

  urlOf(name: string): string | undefined {
    return this.isRemote(name) ? this.#urls[name] : undefined;
  }

  isRemote(name: string): boolean {
    return Object.hasOwn(this.#urls, name);
  }

  local(): Fronds {
    return Fronds.list(
      this.filter((frond) => !frond.isRemote()),
      this.#urls,
    );
  }

  remote(): Fronds {
    return Fronds.list(
      this.filter((frond) => frond.isRemote()),
      this.#urls,
    );
  }

  withoutExtensions(): Fronds {
    return Fronds.list(
      this.filter((frond) => !frond.fromExtension),
      this.#urls,
    );
  }

  /** The fronds once each child in `parents` extends the parent it names, parents first. */
  extending(parents: ReadonlyMap<string, string>): Fronds {
    if (parents.size === 0) return this;

    const extended = new Set(parents.values());
    const made = this.map((frond): FrondDescriptor => {
      const parent = this.named(parents.get(frond.name) ?? '');
      if (parent) return frond.extending(parent);

      return extended.has(frond.name) ? { ...frond, handlers: [] } : frond;
    });

    return Fronds.list(made, this.#urls).parentsFirst(parents);
  }

  parentsFirst(parents: ReadonlyMap<string, string>): Fronds {
    if (parents.size === 0) return this;

    return Fronds.list(
      [
        ...this.filter((frond) => !parents.has(frond.name)),
        ...this.filter((frond) => parents.has(frond.name)),
      ],
      this.#urls,
    );
  }

  /** The frond that hosts an entity, the one whose view holds `field` when it is named — `undefined` when no loaded frond does. */
  owner(entity: string, field?: string): Frond | undefined {
    return this.find((frond) => {
      const declared = frond.entity(entity);

      return (
        declared !== undefined &&
        (field === undefined || field in declared.entityClass.getFields())
      );
    });
  }

  /** The frond whose default facade answers under that key. */
  servingFacade(key: string): Frond | undefined {
    this.#facades ??= new Map(
      this.filter((frond) => !frond.fromExtension).flatMap((frond) =>
        frond.handlers
          .filter((handler) => !handler.surface)
          .map((handler) => [Key.facade(handler.address), frond] as const),
      ),
    );

    return this.#facades.get(key);
  }

  /** What an operation throws, its collectors included; empty when its frond is not in this project. */
  errorsOf(
    address: string,
    operation: string,
    surface?: string,
  ): readonly DeclaredError[] {
    for (const frond of this) {
      const handler = frond.handlers.find(
        (one) => one.address === address && frond.surfacesOf(one).includes(surface),
      );
      const contract = handler?.operations.get(operation);
      if (contract)
        return (
          new Collectors(frond).refusals(contract.errors, contract.binding ?? []) ?? []
        );
    }

    return [];
  }

  entity(name: string): EntityEntry | undefined {
    return this.owner(name)?.entity(name);
  }

  /** Every table, by name — the union of what the fronds declaring it say. */
  schemas(): Map<string, SchemaView> {
    return new SharedTables(this).all;
  }

  /** Every declared entity, sorted. What is DECLARED, not what answers. */
  entityNames(): string[] {
    return this.flatMap((frond) => frond.entities.map((entity) => entity.name)).sort();
  }

  /**
   * The surfaces an address answers on here, `undefined` for the default — none when no loaded frond serves it.
   * Ex: `['public']` for a handler under `handlers/public/` alone.
   */
  surfacesOf(address: string): (string | undefined)[] {
    return this.flatMap((frond) =>
      frond.handlers
        .filter((handler) => handler.address === address)
        .flatMap((handler) => frond.surfacesOf(handler)),
    );
  }

  /** The names a call may address, sorted — what a NOT_FOUND must print. */
  servedNames(surface?: string): string[] {
    return this.flatMap((frond) =>
      frond.handlers
        .filter((handler) => frond.surfacesOf(handler).includes(surface))
        .map((handler) => handler.address),
    ).sort();
  }
}
