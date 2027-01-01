import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { GuardReport } from '../dispatch/GuardReport.js';
import type { Presentation } from '../dispatch/Presentation.js';
import type { DoorKeeping } from '../entry/door.js';
import type { Storage } from '../storage/Storage.js';
import type { SchemaView } from '@fougere/schema';
import type { App } from './App.js';
import type { Assembly } from './Assembly.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import type { Extension } from './Extension.js';
import type { InstalledFrond } from './InstalledFrond.js';
import type { Need } from './Needs.js';

/** The rows of an entity, about to have something stood in front of them. */
export interface EntityRows {
  name: string;
  schema: SchemaView;
  report?: GuardReport;
}

/** The events an app takes, and how one from outside reaches its listeners. */
export interface AppEvents {
  listensTo(): string[];
  deliver(event: string, payload: unknown): Promise<void>;
}

/**
 * A subject the boot does not know: it is called at each moment of the boot, and answers at those it has something to do at.
 * Ex: `RelationModule` stands in front of the rows, then checks every `ref()` once each frond is installed.
 */
export abstract class Module {
  /** What it takes care of, so an app that needs it and does not list it is refused. */
  static readonly keeps: Need;

  constructor(protected readonly assembly: Assembly) {}

  /** The fronds it keeps rows in, read with those of the app. */
  static fronds(_options: CreateAppOptions): readonly FrondDescriptor[] {
    return [];
  }

  /** What it does as the app rises, between the check of the schema and the seeds. */
  static extension(_options: CreateAppOptions): Extension | undefined {
    return undefined;
  }

  /** Whether it answers for an entity itself, which then has no rows. */
  static holds(_options: CreateAppOptions, _entity: string): boolean {
    return false;
  }

  /** Readies itself before any frond is installed. */
  async open(): Promise<void> {}

  /** Registers in a frond what its ports may stand in front of. */
  prepare(_installed: InstalledFrond): void {}

  /** Stands in front of an entity's rows: outside the classes of the project, inside what judges their shape. */
  rows(_entity: EntityRows, inner: Storage): Storage {
    return inner;
  }

  /** Registers in a frond what its classes ask for, once its rows are there. */
  provide(_installed: InstalledFrond): void {}

  /** What completes the answers of an address before its view projects them. */
  presents(_installed: InstalledFrond, _address: string): Presentation | undefined {
    return undefined;
  }

  /** Says what it finds, once every frond is installed. */
  settle(): void {}

  /** Serves what it answers for the app, before the extensions rise. */
  raise(_app: App): void {}

  /** Who listens to the events of this app, when it is what knows. */
  events(): AppEvents | undefined {
    return undefined;
  }

  /** What stands around a request at a door, reading and writing what its caller keeps. */
  atDoor(): DoorKeeping | undefined {
    return undefined;
  }

  /** Starts what waits for the extensions to have risen. */
  risen(): void | Promise<void> {}

  /** Stops what it started. */
  release(): void {}
}

/** A module as it is listed: the class one is made of for each app. */
export interface ModuleType extends Pick<
  typeof Module,
  'keeps' | 'fronds' | 'extension' | 'holds'
> {
  new (assembly: Assembly): Module;
}
