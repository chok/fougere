import type { Storage } from '../storage/Storage.js';
import type { App } from './App.js';
import type { Assembly } from './Assembly.js';
import type { InstalledFrond } from './InstalledFrond.js';
import type { EntityRows, Module, ModuleType } from './Module.js';

/** The modules of one app, asked together: the boot says when, and never who. */
export class Modules {
  private modules: readonly Module[] = [];

  open(types: readonly ModuleType[], assembly: Assembly): void {
    this.modules = types.map((Type) => new Type(assembly));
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

  answers(): Partial<App> {
    return Object.assign({}, ...this.modules.map((module) => module.answers())) as Partial<App>;
  }

  risen(): void {
    for (const module of this.modules) module.risen();
  }

  release(): void {
    for (const module of this.modules) module.release();
  }
}
