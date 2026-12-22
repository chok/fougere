import type { Container } from '@fougere/container';
import { lowerFirst } from '@fougere/schema';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import { decoded } from '../dispatch/decoded.js';
import { HandlerFacade } from '../dispatch/HandlerFacade.js';
import { OperationRoute } from '../dispatch/OperationRoute.js';
import type { Presentation } from '../dispatch/Presentation.js';
import { facadeOperations } from '../entry/facade.js';
import { PresentedFields } from '../module/presenter/PresentedFields.js';
import { PresenterChain } from '../module/presenter/PresenterChain.js';
import { operation } from '../slots.js';
import { contractsKeyOf, facadeKeyOf } from '../wire/Facade.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import type { InstalledFrond } from './InstalledFrond.js';

/** What a frond serves: one facade per handler, and one more per surface it opens. */
export class FrondFacades {
  private readonly presentations = new Map<string, Presentation>();

  constructor(private readonly installed: InstalledFrond) {}

  register(): void {
    const { handlers } = this.installed.frond;
    const defaults = handlers.filter((handler) => !handler.surface);
    const surfaces = handlers.filter((handler) => handler.surface);

    this.createPresentations();
    for (const handler of defaults) this.registerFacade(handler, this.installed.scope);
    this.sayUnhandledEntities(defaults);
    for (const handler of surfaces) this.registerFacade(handler, this.surfaceScope(handler));
    this.saySurfaces(surfaces);
  }

  private createPresentations(): void {
    const { frond, scope, assembly } = this.installed;

    for (const presenter of frond.presenters) {
      const fields = new PresentedFields(frond, presenter);
      assembly.refused.push(...fields.refusals);
      this.presentations.set(presenter.entityName, new PresenterChain(presenter, fields.names, scope));
    }
  }

  private registerFacade(handler: HandlerEntry, scope: Container): void {
    const { container, emissions, membership } = this.installed.assembly;
    const key = facadeKeyOf(handler.address, handler.surface);
    const facade = this.createFacade(key, handler, scope);

    emissions.note(facade.contracts, key);
    container.registerValue(contractsKeyOf(handler.address, handler.surface), facade.contracts);
    membership.register(key, facade.effectiveOperations);
    this.registerRoutes(facade, handler);
    this.registerCalls(key, facade, handler);
  }

  private createFacade(key: string, handler: HandlerEntry, scope: Container): HandlerFacade {
    const { frond, assembly, ownLoggers } = this.installed;

    return new HandlerFacade(handler, scope, {
      key,
      frond: frond.name,
      handlers: frond.handlers,
      operations: assembly.operationModel.forHandler(handler),
      entities: (name) => frond.entity(lowerFirst(name))?.entityClass ?? assembly.entityByName.get(lowerFirst(name)),
      presentation: this.presentations.get(handler.address),
      middlewares: () => assembly.dispatch.middlewaresOf(handler.address),
      hiding: assembly.hiding,
      state: assembly.state,
      enterOperation: (label, fn) => operation.within(label, fn),
      ownLoggers,
    });
  }

  private registerRoutes(facade: HandlerFacade, handler: HandlerEntry): void {
    const { frond, assembly: { dispatch } } = this.installed;

    for (const name of facade.contracts.keys()) {
      for (const surface of frond.surfacesOf(handler)) {
        const address = new RouteAddress({ address: handler.address, operation: name, ...(surface === undefined ? {} : { surface }) });
        dispatch.routes.register(new OperationRoute('local', address, (call) => facade.execute(name, call.invocation)));
      }
    }
  }

  /** The operations as code calls them, under the key a `Facade<PostHandler>` asks for. */
  private registerCalls(key: string, facade: HandlerFacade, { address, surface }: HandlerEntry): void {
    const { container, dispatch } = this.installed.assembly;
    const names = dispatch.routes.operationNames(address, surface);
    const calls = facadeOperations(surface ? dispatch.localDispatcher : dispatch.dispatcher, address, names, surface, (name, answer) => {
      const contract = facade.effectiveOperations.get(name);

      return decoded(contract?.output, answer, contract?.cardinality);
    });

    container.registerValue(key, calls);
    this.sayFacade(key, address);
  }

  private surfaceScope(handler: HandlerEntry): Container {
    const { frond, scope, storages } = this.installed;
    const surfaceScope = scope.createScope();
    const entity = frond.entity(handler.address);
    if (entity) storages.registerSurface(entity, handler, surfaceScope);

    return surfaceScope;
  }

  private sayFacade(key: string, address: string): void {
    const { frond, log, assembly: { container } } = this.installed;
    const operations = Object.keys(container.resolve(key) as object).join(', ');

    log.debug(`${key} [${operations}]`
      + (frond.entity(address) ? '' : ' — no entity of that name: no storage, no projection, no presenter'));
  }

  private sayUnhandledEntities(handlers: readonly HandlerEntry[]): void {
    const handled = new Set(handlers.map((handler) => handler.address));

    for (const { name } of this.installed.frond.entities) {
      if (!handled.has(name)) this.installed.log.debug(`${name} — entity only, no handler: exposes nothing`);
    }
  }

  private saySurfaces(handlers: readonly HandlerEntry[]): void {
    const { frond, log } = this.installed;
    const surfaces = [...new Set(handlers.map((handler) => handler.surface))].sort();

    for (const surface of surfaces) {
      const served = handlers.filter((handler) => handler.surface === surface).map((handler) => handler.address).sort();
      const absent = frond.entities.map((entity) => entity.name).filter((name) => !served.includes(name));

      log.info(`surface '${surface}' — ${served.length} entit${served.length === 1 ? 'y' : 'ies'}: ${served.join(', ')}`
        + (absent.length > 0 ? ` (not served: ${absent.join(', ')})` : ''));
    }
  }
}
