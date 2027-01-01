import type { Fronds } from '../descriptor/Fronds.js';
import type { Reason } from '../Reason.js';
import { Needs } from './Needs.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import type { Presentation } from '../dispatch/Presentation.js';
import type { DoorKeeping } from '../entry/door.js';
import type { Storage } from '../storage/Storage.js';
import type { App } from './App.js';
import type { Assembly } from './Assembly.js';
import type { CreateAppOptions } from './CreateAppOptions.js';
import type { Extension } from './Extension.js';
import type { InstalledFrond } from './InstalledFrond.js';
import type { AppEvents, EntityRows, Module, ModuleType } from './Module.js';

/** The modules of one app, asked together: the boot says when, and never who. */
export class Modules {
  private modules: readonly Module[] = [];

  constructor(
    private readonly types: readonly ModuleType[],
    private readonly options: CreateAppOptions,
  ) {}

  /** What these fronds ask for and none of them takes care of. */
  missingModules(fronds: Fronds): Reason[] {
    return new Needs(fronds, this.options).missingFrom(
      new Set(this.types.map((type) => type.keeps)),
    );
  }

  fronds(): FrondDescriptor[] {
    return this.types.flatMap((type) => type.fronds(this.options));
  }

  extensions(): (Extension | undefined)[] {
    return this.types.map((type) => type.extension(this.options));
  }

  /** Whether one of them answers for the entity itself, which then has no rows. */
  holds(entity: string): boolean {
    return this.types.some((type) => type.holds(this.options, entity));
  }

  async open(assembly: Assembly): Promise<void> {
    this.modules = this.types.map((Type) => new Type(assembly));
    for (const module of this.modules) await module.open();
  }

  prepare(installed: InstalledFrond): void {
    for (const module of this.modules) module.prepare(installed);
  }

  presents(installed: InstalledFrond, address: string): Presentation | undefined {
    return this.modules
      .map((module) => module.presents(installed, address))
      .find((presentation) => presentation !== undefined);
  }

  atDoor(): DoorKeeping | undefined {
    return this.modules
      .map((module) => module.atDoor())
      .find((keeping) => keeping !== undefined);
  }

  /** The first listed stands outermost. */
  rows(entity: EntityRows, rows: Storage): Storage {
    return this.modules.reduceRight((inner, module) => module.rows(entity, inner), rows);
  }

  provide(installed: InstalledFrond): void {
    for (const module of this.modules) module.provide(installed);
  }

  settle(): void {
    for (const module of this.modules) module.settle();
  }

  raise(app: App): void {
    for (const module of this.modules) module.raise(app);
  }

  events(): AppEvents | undefined {
    return this.modules
      .map((module) => module.events())
      .find((events) => events !== undefined);
  }

  async risen(): Promise<void> {
    for (const module of this.modules) await module.risen();
  }

  release(): void {
    for (const module of this.modules) module.release();
  }
}
