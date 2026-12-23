import type { Findings } from '../Findings.js';
import type { Container } from '@fougere/container';
import type { Plugged } from '../wire/Plugged.js';
import type { StateShape } from '../wire/StateShape.js';
import type { SchemaView } from '@fougere/schema';
import type { Logger } from '../builtin/Logger.js';
import type { Emissions } from '../module/fact/Emissions.js';
import type { EffectiveOperationModel } from '../operation/EffectiveOperationModel.js';
import type { Fronds } from '../descriptor/Fronds.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import type { DoorAround } from '../entry/door.js';
import type { RowHosts } from '../module/relation/RowHosts.js';
import type { Relations } from '../module/relation/Relations.js';
import type { RelationCheck } from '../module/relation/RelationCheck.js';
import type { StateKeeping } from '../module/state/StateKeeping.js';
import type { AppDispatch } from './AppDispatch.js';
import type { InstalledFrond } from './InstalledFrond.js';
import type { Modules } from './Modules.js';
import type { Membership } from './Membership.js';
import type { Remotes } from './Remotes.js';

/** What the app is made of while it is being made, handed to every frond in turn. */
export interface Assembly {
  container: Container;
  /** What answers each extension point here, written as it is installed — read by `app.extensionPoints()`. */
  plugged: Plugged[];
  emissions: Emissions;
  /** The subjects this app stands on, each called at its moments. */
  modules: Modules;
  /** How a call is sent, and what runs around it. */
  dispatch: AppDispatch;
  /** What the app answers about what it serves, filled as each frond is installed. */
  membership: Membership;
  /** The other processes, absent when every frond runs here. */
  remotes: Remotes | undefined;
  /** Every `ports:` key some frond actually settled — what is left is a typo. */
  boundPorts: Set<string>;
  /** Where a check writes what it finds — collected across fronds, said together. */
  findings: Findings;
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
  /** An entity that keeps a field from its callers, absent when none does. */
  hiding: string | undefined;
  /** The fronds this process has finished installing, by name — a child reads its parent's. */
  installed: Map<string, InstalledFrond>;
  /** What stands around the requests of each address, at the door that answers for it. */
  doorMiddlewaresAt: Map<string, DoorAround[]>;
  /** What `state:` keeps of each caller, absent when it declares nothing. */
  keeping: StateKeeping | undefined;
  log: Logger;
  options: CreateAppOptions;
  /** What a call's `state` may hold, read off every extension this process mounts. */
  state: StateShape;
}
