import type { Container } from '@fougere/container';
import type { Plugged } from '../wire/Plugged.js';
import type { StateShape } from '../wire/StateShape.js';
import type { SchemaView } from '@fougere/schema';
import type { Logger } from '../builtin/Logger.js';
import type { Dispatcher } from '../dispatch/Dispatcher.js';
import type { RouteRegistry } from '../dispatch/RouteRegistry.js';
import type { Emissions } from '../module/fact/Emissions.js';
import type { EffectiveOperationModel } from '../operation/EffectiveOperationModel.js';
import type { EffectiveOperationsMap } from '../operation/EffectiveOperationsMap.js';
import type { Fronds } from '../descriptor/Fronds.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import type { Diagnostic } from '../diagnostic.js';
import type { DoorAround } from '../entry/door.js';
import type { RowHosts } from '../module/relation/RowHosts.js';
import type { Relations } from '../module/relation/Relations.js';
import type { RelationCheck } from '../module/relation/RelationCheck.js';
import type { InstalledFrond } from './InstalledFrond.js';

/** What the app is made of while it is being made, handed to every frond in turn. */
export interface Assembly {
  container: Container;
  /** What answers each extension point here, written as it is installed — read by `app.extensionPoints()`. */
  plugged: Plugged[];
  routeRegistry: RouteRegistry;
  emissions: Emissions;
  dispatcher: Dispatcher;
  /** A facade under a named surface answers only what that surface serves. */
  localDispatcher: Dispatcher;
  /** Filled per façade key, read back by `operationsFor` and the identity card. */
  effectiveByKey: Map<string, EffectiveOperationsMap>;
  /** Every `ports:` key some frond actually settled — what is left is a typo. */
  boundPorts: Set<string>;
  /** Where a check writes what does not hold — collected across fronds, refused together. */
  refused: Diagnostic[];
  /** The references this process reads itself, judged once every frond installed. */
  relationChecks: RelationCheck[];
  /** Which rows name which, and who holds each reference. */
  relations: Relations;
  /** Where each entity is hosted — one answer for a frond's storage, its frames and its surfaces. */
  rowHosts: RowHosts;
  /** What the model resolved before the boot performed any side effect. */
  operationModel: EffectiveOperationModel;
  /** Every frond this process read, whichever process serves it. */
  fronds: Fronds;
  entityByName: Map<string, SchemaView>;
  frondOf: Map<string, string>;
  /** Read at call time and never at boot, so a late registration still applies. */
  getMiddlewares: (address: string) => AppMiddleware[];
  /** Take a middleware on — every entity when no entity is named. */
  use: (middleware: AppMiddleware, entity?: string) => void;
  /** The fronds this process has finished installing, by name — a child reads its parent's. */
  installed: Map<string, InstalledFrond>;
  /** What stands around the requests of each address, at the door that answers for it. */
  doorMiddlewaresAt: Map<string, DoorAround[]>;
  log: Logger;
  options: CreateAppOptions;
  /** What a call's `state` may hold, read off every extension this process mounts. */
  state: StateShape;
}
