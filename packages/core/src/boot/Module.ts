import type { GuardReport } from '../dispatch/GuardReport.js';
import type { Storage } from '../storage/Storage.js';
import type { SchemaView } from '@fougere/schema';
import type { App } from './App.js';
import type { Assembly } from './Assembly.js';
import type { InstalledFrond } from './InstalledFrond.js';

/** The rows of an entity, about to have something stood in front of them. */
export interface EntityRows {
  name: string;
  schema: SchemaView;
  report?: GuardReport;
}

/**
 * A subject the boot does not know: it is called at each moment of the boot, and answers at those it has something to do at.
 * Ex: `RelationModule` stands in front of the rows, then checks every `ref()` once each frond is installed.
 */
export abstract class Module {
  constructor(protected readonly assembly: Assembly) {}

  /** Stands in front of an entity's rows: outside the classes of the project, inside what judges their shape. */
  rows(_entity: EntityRows, inner: Storage): Storage {
    return inner;
  }

  /** Registers in a frond what its classes ask for, once its rows are there. */
  provide(_installed: InstalledFrond): void {}

  /** Says what it finds, once every frond is installed. */
  settle(): void {}

  /** Serves what it answers for the app, before the extensions rise. */
  raise(_app: App): void {}

  /** What the app answers through it. */
  answers(): Partial<App> {
    return {};
  }

  /** Starts what waits for the extensions to have risen. */
  risen(): void {}

  /** Stops what it started. */
  release(): void {}
}

/** A module as it is listed: the class one is made of for each app. */
export type ModuleType = new (assembly: Assembly) => Module;
