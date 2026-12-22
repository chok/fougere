import type { Container } from '@fougere/container';
import type { SchemaView } from '@fougere/schema';
import type { Fronds } from '../descriptor/Fronds.js';
import { storageKeyOf, type Storage } from '../storage/Storage.js';
import type { AppDispatch } from './AppDispatch.js';
import type { Remotes } from './Remotes.js';
import type { Dispatcher } from '../dispatch/Dispatcher.js';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import type { Logger } from '../builtin/Logger.js';
import { addressOf, facadeKeyOf, isFacadeKey } from '../wire/Facade.js';
import { presenterKeyOf } from '../prefab/presenter.js';
import { callOperations } from '../entry/facade.js';
import { decoded } from '../dispatch/decoded.js';

/** The one wording for "nobody hosts this here", with both ways out. */
const notLoaded = (entity: string) =>
  `The frond that serves ${entity} is not in this process.\n` +
  `  - leave it out of processes: in fougere.config.ts, or\n` +
  `  - give it a process of its own there`;

/** What an app answers about what it serves is built from — every answer is about a SERVED entity. */
export interface Serving {
  container: Container;
  fronds: Fronds;
  remotes: Remotes | undefined;
  dispatch: AppDispatch;
  log: Logger;
}

/** What an app answers about what it serves; `facadeFor` is the rule. */
export class Membership {
  private readonly saidAbsent = new Set<string>();

  private readonly servedHere: Fronds;

  private readonly operations = new Map<string, Map<string, EffectiveOperation>>();

  constructor(private readonly serving: Serving) {
    this.servedHere = serving.fronds.servedHere();
  }

  /** Notes what a facade serves, under its key. */
  register(key: string, operations: Map<string, EffectiveOperation>): void {
    this.operations.set(key, operations);
  }

  resolve<T>(name: string): T {
    try {
      return this.serving.container.resolve<T>(name);
    } catch (err) {
      if (isFacadeKey(name) && !this.serving.remotes) throw new Error(notLoaded(addressOf(name)), { cause: err });
      throw err;
    }
  }

  async schemaFor(entity: string): Promise<SchemaView> {
    const { fronds, remotes } = this.serving;
    const found = fronds.entity(entity);
    if (found) return found.entityClass;
    if (!remotes) throw new Error(notLoaded(entity));

    const stored = await remotes.router.schemaOf(entity);
    if (!stored) {
      throw new Error(
        `${entity} is not stored by this process or any remote, so it has no schema here. Call its operations instead.`,
      );
    }

    return stored;
  }

  facadeFor(address: string, surface?: string): Record<string, Function> | undefined {
    const { dispatcher, localDispatcher, routes } = this.serving.dispatch;
    if (!surface) return this.facadeAt(facadeKeyOf(address), true) && this.callsAt(address, undefined, dispatcher);

    const own = this.facadeAt(facadeKeyOf(address, surface), false) && this.callsAt(address, surface, localDispatcher);
    const surfaces = this.servedHere.surfacesOf(address);
    if (surfaces.length === 0) {
      this.sayNoSurfaceAcross(address, surface);

      return own;
    }

    if (!surfaces.includes(surface)) return undefined;
    if (this.answersOwn(address, surface)) return own;

    return this.facadeAt(facadeKeyOf(address), false)
      ? callOperations(localDispatcher, address, routes.operationNames(address, surface), surface)
      : undefined;
  }

  operationsFor(address: string, surface?: string): Map<string, EffectiveOperation> | undefined {
    if (!surface) return this.operations.get(facadeKeyOf(address));

    const own = this.operations.get(facadeKeyOf(address, surface));
    const surfaces = this.servedHere.surfacesOf(address);
    if (surfaces.length === 0) return own;

    if (!surfaces.includes(surface)) return undefined;

    return this.answersOwn(address, surface) ? own : this.operations.get(facadeKeyOf(address));
  }

  private answersOwn(address: string, surface: string): boolean {
    return this.servedHere.some((frond) => frond.handlers.some((handler) => handler.address === address && handler.surface === surface));
  }

  /** The storage an entity is backed by, through its owning frond's scope. */
  storageFor(entity: string): Storage | undefined {
    return this.ownedBy<Storage>(entity, storageKeyOf(entity));
  }

  presenterFor(entity: string): unknown | undefined {
    return this.ownedBy(entity, presenterKeyOf(entity));
  }

  private ownedBy<T>(entity: string, key: string): T | undefined {
    const { fronds, container } = this.serving;
    const scopeKey = `frond:${fronds.owner(entity)?.name}`;
    if (!container.has(scopeKey)) return undefined;

    const scope = container.resolve<Container>(scopeKey);

    return scope.has(key) ? scope.resolve<T>(key) : undefined;
  }

  private facadeAt(key: string, topology: boolean): Record<string, Function> | undefined {
    try {
      return topology
        ? this.resolve<Record<string, Function>>(key)
        : this.serving.container.resolve<Record<string, Function>>(key);
    } catch {
      return undefined;
    }
  }

  private callsAt(address: string, surface: string | undefined, through: Dispatcher): Record<string, Function> {
    const { routes } = this.serving.dispatch;
    const names = routes.operationNames(address, surface);
    if (names.length === 0) return callOperations(through, address, undefined, surface);
    const effective = this.operations.get(facadeKeyOf(address, surface));

    return callOperations(through, address, names, surface, (operation, answer) => {
      const contract = effective?.get(operation);

      return decoded(contract?.output, answer, contract?.cardinality);
    });
  }

  private sayNoSurfaceAcross(entity: string, surface: string): void {
    if (!this.serving.remotes || this.saidAbsent.has(`${surface}:${entity}`)) return;
    this.saidAbsent.add(`${surface}:${entity}`);
    this.serving.log.warn(
      `The surface '${surface}' of ${entity} is not served: its frond runs in another process. `
      + 'The default operations answer instead.',
    );
  }
}
