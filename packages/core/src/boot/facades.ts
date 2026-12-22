import type { Container } from '@fougere/container';
import type { Presentation } from '../dispatch/Presentation.js';
import { lowerFirst } from '@fougere/schema';
import type { Logger } from '../builtin/Logger.js';
import type { OwnLogger } from '../builtin/OwnLoggers.js';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import type { Frond } from '../descriptor/Frond.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { operation } from '../slots.js';
import { HandlerFacade } from '../dispatch/HandlerFacade.js';
import { contractsKeyOf, facadeKeyOf } from '../wire/Facade.js';
import { PresenterChain } from '../module/presenter/PresenterChain.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import { OperationRoute } from '../dispatch/OperationRoute.js';
import { facadeOperations } from '../entry/facade.js';
import { decoded } from '../dispatch/decoded.js';
import type { Assembly } from './install.js';
import { registerSurfaceStorage } from './storages.js';

export interface Building {
  frond: Frond;
  assembly: Assembly;
  /** The frond's own, which a presenter is resolved through whatever audience the facade serves. */
  scope: Container;
  ownLogger: OwnLogger;
  frondLog: Logger;
  /** What each `Present<Post>` chain computes, by the entity it sits on. */
  presenterFields: ReadonlyMap<string, string[]>;
}

function presentationOf({ frond, scope, presenterFields }: Building, handler: HandlerEntry): Presentation | undefined {
  const presenter = frond.presenters.find((one) => one.entityName === handler.address);

  return presenter && new PresenterChain(presenter, presenterFields.get(presenter.entityName) ?? presenter.fields, scope);
}

function buildFacadeInto(
  building: Building,
  handler: HandlerEntry,
  targetScope: Container,
  facadeKey: string,
): void {
  const { frond, assembly, ownLogger } = building;
  const {
    container, routeRegistry, emissions, dispatcher, localDispatcher, effectiveByKey,
    operationModel, getMiddlewares,
  } = assembly;


  const facade = new HandlerFacade(handler, targetScope, {
    key: facadeKey,
    frond: frond.name,
    handlers: frond.handlers,
    operations: operationModel.forHandler(handler),
    entities: (name) => frond.entity(lowerFirst(name))?.entityClass ?? assembly.entityByName.get(lowerFirst(name)),
    presentation: presentationOf(building, handler),
    middlewares: () => getMiddlewares(handler.address),
    state: assembly.state,
    enterOperation: (label, fn) => operation.within(label, fn),
    ownLogger,
  });

  emissions.note(facade.contracts, facadeKey);
  container.registerValue(contractsKeyOf(handler.address, handler.surface), facade.contracts);
  effectiveByKey.set(facadeKey, facade.effectiveOperations);

  for (const operation of facade.contracts.keys()) {
    for (const surface of frond.surfacesOf(handler)) {
      routeRegistry.register(new OperationRoute(
        'local',
        new RouteAddress({
          address: handler.address,
          operation,
          ...(surface !== undefined ? { surface } : {}),
        }),
        (call) => facade.execute(operation, call.invocation),
      ));
    }
  }

  container.registerValue(facadeKey, facadeOperations(
    handler.surface ? localDispatcher : dispatcher,
    handler.address,
    routeRegistry.operationNames(handler.address, handler.surface),
    handler.surface,
    (operation, answer) => {
      const contract = facade.effectiveOperations.get(operation);

      return decoded(contract?.output, answer, contract?.cardinality);
    },
  ));
}

export function noteRemoteFrond(frond: Frond, { operationModel, effectiveByKey, emissions, contractsOf, log, plugged }: Assembly): void {
  log.child(frond.name).info('declared remote — not hosted locally');
  plugged.push({ point: 'served at', by: 'name', frond: frond.name, answers: [frond.url ?? 'another process'] });
  for (const handler of frond.handlers) {
    const key = facadeKeyOf(handler.address, handler.surface);
    const operations = operationModel.forHandler(handler);
    effectiveByKey.set(key, operations);
    emissions.note(contractsOf(operations), key);
  }
}

function sayFacade(building: Building, facadeKey: string, entity: EntityEntry | undefined): void {
  const operations = Object.keys(building.assembly.container.resolve(facadeKey) as object).join(', ');
  building.frondLog.debug(`${facadeKey} [${operations}]`
    + (entity ? '' : ' — no entity of that name: no storage, no projection, no presenter'));
}

export function buildDefaultFacades(building: Building, handlers: readonly HandlerEntry[]): void {
  for (const handler of handlers) {
    const entity = building.frond.entity(handler.address);
    const facadeKey = facadeKeyOf(handler.address);
    buildFacadeInto(building, handler, building.scope, facadeKey);
    sayFacade(building, facadeKey, entity);
  }
}

export function sayUnhandledEntities(building: Building, handlers: readonly HandlerEntry[]): void {
  const handled = new Set(handlers.map((handler) => handler.address));
  for (const entity of building.frond.entities) {
    if (!handled.has(entity.name)) building.frondLog.debug(`${entity.name} — entity only, no handler: exposes nothing`);
  }
}

export function buildSurfaceFacades(building: Building, handlers: readonly HandlerEntry[]): void {
  for (const handler of handlers) {
    const entity = building.frond.entity(handler.address);
    const surfaceScope = building.scope.createScope();
    if (entity) registerSurfaceStorage(entity, handler, surfaceScope, building);

    const facadeKey = facadeKeyOf(handler.address, handler.surface);
    buildFacadeInto(building, handler, surfaceScope, facadeKey);
    sayFacade(building, facadeKey, entity);
  }
}

export function sayWhatSurfacesServe(frond: Frond, handlers: readonly HandlerEntry[], frondLog: Logger): void {
  const surfaceNames = [...new Set(handlers.map((h) => h.surface as string))].sort();
  for (const surfaceName of surfaceNames) {
    const served = handlers.filter((h) => h.surface === surfaceName).map((h) => h.address).sort();
    const absent = frond.entities.map((e) => e.name).filter((n) => !served.includes(n));
    frondLog.info(
      `surface '${surfaceName}' — ${served.length} entit${served.length === 1 ? 'y' : 'ies'}: ${served.join(', ')}` +
      (absent.length > 0 ? ` (not served: ${absent.join(', ')})` : ''),
    );
  }
}
