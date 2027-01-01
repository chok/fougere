import { resolve } from 'node:path';
import { BootError, type FougereConfig } from '@fougere/core';
import { Project } from '@fougere/core/node';

export interface FougereModuleOptions extends FougereConfig {
  /** Where `fronds/` lives, relative to the app's rootDir — found on its own (`Project.around`), so written only when it is elsewhere. */
  root?: string;
}

/** The `fougere:` key of `nuxt.config`: where the project is, and what it says over `fougere.config.ts`. */
export class ModuleOptions {
  constructor(private readonly options: FougereModuleOptions) {}

  rootFrom(directory: string): string {
    return this.options.root
      ? resolve(directory, this.options.root)
      : Project.around(directory).root;
  }

  /**
   * The config these options state, refused when one holds code the server bundle cannot carry.
   * Ex: `fougere: { platform: [log()] }` is refused, since `log()` belongs in fougere.config.ts.
   */
  get config(): Partial<FougereConfig> {
    const entries = Object.entries(this.options).filter(
      ([key, value]) => key !== 'root' && value !== undefined,
    );
    const code = entries.find(([, value]) => ModuleOptions.holdsCode(value))?.[0];
    if (code !== undefined) {
      throw new BootError({
        code: 'nuxt-option-holds-code',
        subject: `fougere.${code}`,
        message: `fougere.${code} in nuxt.config holds code, which the server bundle cannot carry: write it in fougere.config.ts.`,
        filePath: 'nuxt.config.ts',
      });
    }

    return Object.fromEntries(entries) as Partial<FougereConfig>;
  }

  private static holdsCode(value: unknown): boolean {
    if (typeof value === 'function') return true;
    if (Array.isArray(value)) return value.some((item) => ModuleOptions.holdsCode(item));
    if (value === null || typeof value !== 'object') return false;
    if (Object.getPrototypeOf(value) !== Object.prototype) return true;

    return Object.values(value).some((item) => ModuleOptions.holdsCode(item));
  }
}
