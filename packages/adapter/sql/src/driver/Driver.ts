import { BootError } from '@fougere/core';
import type { createRequire } from 'node:module';
import type { join } from 'node:path';
import { builtin } from './Builtin.js';

interface Engine {
  name: string;
  /** The packages it opens with, in the order it takes them. */
  packages: readonly string[];
}

/**
 * The packages an engine opens with, found from the app that installed them.
 *
 * Documented: [sources](https://fougere.dev/docs/data/storage).
 */
export class Driver {
  constructor(
    private readonly engine: Engine,
    private readonly from = process.cwd(),
  ) {}

  /** Each package, loaded, in the order the engine names them. */
  modules(): any[] {
    const { packages } = this.engine;
    const require = this.require();
    const missing = packages.filter((name) => !this.resolves(require, name));
    if (missing.length > 0) this.refuseMissing(missing);

    return packages.map((name) => this.load(require, name));
  }

  /** Refuses the packages none of these directories has installed, and loads none. */
  check(directories: readonly string[]): void {
    const installs = directories.map((directory) => this.require(directory));
    const missing = this.engine.packages.filter(
      (name) => !installs.some((require) => this.resolves(require, name)),
    );
    if (missing.length > 0) this.refuseMissing(missing);
  }

  /** The first line of what an engine's package threw. */
  static messageOf(error: unknown): string {
    return error instanceof Error ? error.message.split('\n')[0]! : String(error);
  }

  private require(from = this.from): NodeJS.Require {
    const { createRequire: createRequireFrom } = builtin<{
      createRequire: typeof createRequire;
    }>('node:module', this.engine.name);
    const { join: joinPath } = builtin<{ join: typeof join }>(
      'node:path',
      this.engine.name,
    );

    return createRequireFrom(joinPath(from, 'package.json'));
  }

  private resolves(require: NodeJS.Require, name: string): boolean {
    try {
      require.resolve(name);

      return true;
    } catch {
      return false;
    }
  }

  private load(require: NodeJS.Require, name: string): unknown {
    const { engine, from } = this;
    try {
      return require(name);
    } catch (error) {
      throw new BootError({
        code: 'driver-broken',
        subject: engine.name,
        message: `The ${engine.name} database needs '${name}', which is installed in ${from} but fails to load: ${Driver.messageOf(error)}`,
        cause: error,
      });
    }
  }

  private refuseMissing(missing: readonly string[]): never {
    const { engine, from } = this;
    throw new BootError({
      code: 'driver-missing',
      subject: engine.name,
      message:
        `The ${engine.name} database needs ${missing.map((name) => `'${name}'`).join(' and ')}, which is not installed in ${from}.\n` +
        `Install it: pnpm add ${missing.join(' ')}`,
    });
  }
}
