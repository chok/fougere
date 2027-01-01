import { BootError } from '../BootError.js';
import module from 'node:module';
import { pathToFileURL } from 'node:url';

interface BunRuntime {
  plugin(plugin: { name: string; setup(build: BunBuild): void }): void;
}

interface BunBuild {
  onResolve(
    options: { filter: RegExp },
    resolve: (args: { path: string }) => { path: string } | undefined,
  ): void;
}

/** What `@fronds/<name>` stands for in a built server, taught to the runtime that loads it. */
export class FrondAliases {
  private readonly entries: readonly (readonly [alias: string, directory: string])[];

  constructor(aliases: Readonly<Record<string, string>>) {
    this.entries = Object.entries(aliases).sort(
      ([left], [right]) => right.length - left.length,
    );
  }

  register(): void {
    const { Bun: bun } = globalThis as { Bun?: BunRuntime };
    if (typeof module.registerHooks === 'function') this.registerOnNode();
    else if (bun) this.registerOnBun(bun);
    else {
      throw new BootError({
        code: 'runtime-without-resolve-hook',
        message:
          'This runtime offers no resolve hook, so `@fronds/<name>` cannot be resolved in what `fougere build` wrote. Node 22.15 or Bun.',
      });
    }
  }

  private registerOnNode(): void {
    module.registerHooks({
      resolve: (specifier, context, next) => {
        const file = this.fileOf(specifier);

        return next(file ? pathToFileURL(file).href : specifier, context);
      },
    });
  }

  private registerOnBun(bun: BunRuntime): void {
    const scopes = [...new Set(this.entries.map(([alias]) => alias.split('/')[0]!))];
    bun.plugin({
      name: 'fronds',
      setup: (build) => {
        build.onResolve({ filter: new RegExp(`^(${scopes.join('|')})/`) }, ({ path }) => {
          const file = this.fileOf(path);

          return file ? { path: file } : undefined;
        });
      },
    });
  }

  private fileOf(specifier: string): string | undefined {
    const entry = this.entries.find(
      ([alias]) => specifier === alias || specifier.startsWith(`${alias}/`),
    );

    return entry && entry[1] + specifier.slice(entry[0].length);
  }
}
