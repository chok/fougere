import type { Container } from '@fougere/container';
import type { SchemaView } from '@fougere/schema';
import { Fronds } from '../descriptor/Fronds.js';
import type { RemoteRouter } from './remote.js';
import type { Dispatcher } from '../dispatch/Dispatcher.js';
import type { RouteRegistry } from '../dispatch/RouteRegistry.js';
import type { EffectiveOperationsMap } from '../operation/EffectiveOperationsMap.js';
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

export function ownedBy<T>(fronds: Fronds, container: Container, entity: string, key: string): T | undefined {
  const owner = fronds.owner(entity);
  const scopeKey = `frond:${owner?.name}`;
  if (!owner || !container.has(scopeKey)) return undefined;

  const scope = container.resolve<Container>(scopeKey);

  return scope.has(key) ? scope.resolve<T>(key) : undefined;
}

/** What an app answers about what it serves is built from — every answer is about a SERVED entity. */
export interface Serving {
  container: Container;
  fronds: Fronds;
  remoteRouter: RemoteRouter | undefined;
  dispatcher: Dispatcher;
  localDispatcher: Dispatcher;
  routeRegistry: RouteRegistry;
  effectiveByKey: Map<string, EffectiveOperationsMap>;
  log: Logger;
  remotes?: Readonly<Record<string, string>>;
}

/** What an app answers about what it serves; `facadeFor` is the rule. */
export class Membership {
  private readonly saidAbsent = new Set<string>();

  private readonly servedHere: Fronds;

  constructor(private readonly serving: Serving) {
    this.servedHere = Fronds.list(serving.fronds.filter((frond) => !(serving.remotes && Object.hasOwn(serving.remotes, frond.name))));
  }

  resolve<T>(name: string): T {
    try {
      return this.serving.container.resolve<T>(name);
    } catch (err) {
      if (isFacadeKey(name) && !this.serving.remoteRouter) throw new Error(notLoaded(addressOf(name)), { cause: err });
      throw err;
    }
  }

  async schemaFor(entity: string): Promise<SchemaView> {
    const { fronds, remoteRouter } = this.serving;
    const found = fronds.entity(entity);
    if (found) return found.entityClass;
    if (!remoteRouter) throw new Error(notLoaded(entity));

    const stored = await remoteRouter.schemaOf(entity);
    if (!stored) {
      throw new Error(
        `${entity} is not stored by this process or any remote, so it has no schema here. Call its operations instead.`,
      );
    }

    return stored;
  }

  facadeFor(address: string, surface?: string): Record<string, Function> | undefined {
    const { dispatcher, localDispatcher, routeRegistry } = this.serving;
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
      ? callOperations(localDispatcher, address, routeRegistry.operationNames(address, surface), surface)
      : undefined;
  }

  operationsFor(address: string, surface?: string): EffectiveOperationsMap | undefined {
    const { effectiveByKey } = this.serving;
    if (!surface) return effectiveByKey.get(facadeKeyOf(address));

    const own = effectiveByKey.get(facadeKeyOf(address, surface));
    const surfaces = this.servedHere.surfacesOf(address);
    if (surfaces.length === 0) return own;

    if (!surfaces.includes(surface)) return undefined;

    return this.answersOwn(address, surface) ? own : effectiveByKey.get(facadeKeyOf(address));
  }

  private answersOwn(address: string, surface: string): boolean {
    return this.servedHere.some((frond) => frond.handlers.some((handler) => handler.address === address && handler.surface === surface));
  }

  presenterFor(entity: string): unknown | undefined {
    const { fronds, container } = this.serving;

    return ownedBy(fronds, container, entity, presenterKeyOf(entity));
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
    const { routeRegistry, effectiveByKey } = this.serving;
    const names = routeRegistry.operationNames(address, surface);
    if (names.length === 0) return callOperations(through, address, undefined, surface);
    const effective = effectiveByKey.get(facadeKeyOf(address, surface));

    return callOperations(through, address, names, surface, (operation, answer) => {
      const contract = effective?.get(operation);

      return decoded(contract?.output, answer, contract?.cardinality);
    });
  }

  private sayNoSurfaceAcross(entity: string, surface: string): void {
    if (!this.serving.remoteRouter || this.saidAbsent.has(`${surface}:${entity}`)) return;
    this.saidAbsent.add(`${surface}:${entity}`);
    this.serving.log.warn(
      `The surface '${surface}' of ${entity} is not served: its frond runs in another process. `
      + 'The default operations answer instead.',
    );
  }
}
