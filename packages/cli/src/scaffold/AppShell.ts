import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { applyEdits, modify } from 'jsonc-parser';
import { builders, generateCode, parseModule } from 'magicast';
import { addNuxtModule, addVitePlugin, getDefaultExportOptions } from 'magicast/helpers';
import { Manifest } from './Manifest.js';
import type { Scaffold, Wire } from './Scaffold.js';

/** An app its host's own tool wrote, which Fougere's part is added to. */
export class AppShell {
  constructor(
    private readonly directory: string,
    /** Where the project keeps its fronds, those of other repositories and the facade module. */
    private readonly project: { fronds: string; remotes: string; facade: string },
  ) {}

  add({ remove = [], dependencies, devDependencies, wire, facade }: Scaffold): void {
    for (const path of remove)
      rmSync(join(this.directory, path), { recursive: true, force: true });
    this.becomeMember();
    new Manifest(this.directory).change((content) => {
      if (dependencies)
        content.dependencies = { ...content.dependencies, ...dependencies };
      if (devDependencies)
        content.devDependencies = { ...content.devDependencies, ...devDependencies };
    });
    if (wire) this.wire(wire);
    if (facade?.kind === 'paths')
      this.pointAtFacade(join(this.directory, facade.file), facade.compilerOptions);
    if (facade?.kind === 'kitAlias') this.aliasFacade(join(this.directory, facade.file));
  }

  /** The project's root says which package manager it is for, and an app says nothing of it. */
  private becomeMember(): void {
    rmSync(join(this.directory, 'pnpm-workspace.yaml'), { force: true });
    new Manifest(this.directory).change((content) => {
      delete content.packageManager;
    });
  }

  private wire(gesture: Wire): void {
    const path = join(this.directory, gesture.file);
    if (!existsSync(path))
      throw new Error(
        `The shell wrote no ${gesture.file} — the host's tool changed what it writes.`,
      );
    const source = readFileSync(path, 'utf8');
    const module = parseModule(source);

    if (gesture.kind === 'nuxtModule')
      addNuxtModule(module, gesture.module, gesture.configKey, gesture.options);
    if (gesture.kind === 'vitePlugin') {
      addVitePlugin(module, {
        from: gesture.from,
        imported: gesture.imported,
        constructor: gesture.imported,
        options: gesture.options,
        index: 0,
      });
    }
    if (gesture.kind === 'wrapExport') {
      module.imports.$prepend({ from: gesture.from, imported: gesture.imported });
      const args = gesture.options
        ? [module.exports.default, gesture.options]
        : [module.exports.default];
      module.exports.default = builders.functionCall(gesture.imported, ...args);
    }

    this.write(path, source, module);
  }

  private aliasFacade(path: string): void {
    const source = readFileSync(path, 'utf8');
    const module = parseModule(source);
    const plugins = getDefaultExportOptions(module).plugins as {
      $callee?: string;
      $args: Record<string, unknown>[];
    }[];
    const kit = plugins.find((plugin) => plugin.$callee === 'sveltekit')?.$args[0];
    if (!kit)
      throw new Error(
        `${path} calls no sveltekit() — the host's tool changed what it writes.`,
      );
    kit.alias = {
      ...(kit.alias as Record<string, string> | undefined),
      '@fronds/facade': this.relative(path, this.project.facade),
      '@fronds': this.relative(path, this.project.fronds),
    };
    this.write(path, source, module);
  }

  private pointAtFacade(
    path: string,
    compilerOptions: Record<string, unknown> = {},
  ): void {
    const settings: [string[], unknown][] = [
      [
        ['compilerOptions', 'paths', '@fronds/facade'],
        [this.relative(path, this.project.facade)],
      ],
      [
        ['compilerOptions', 'paths', '@fronds/*'],
        [this.project.fronds, this.project.remotes].map(
          (directory) => `${this.relative(path, directory)}/*`,
        ),
      ],
      ...Object.entries(compilerOptions).map(([key, value]): [string[], unknown] => [
        ['compilerOptions', key],
        value,
      ]),
    ];
    const text = settings.reduce(
      (current, [key, value]) =>
        applyEdits(
          current,
          modify(current, key, value, {
            formattingOptions: { insertSpaces: true, tabSize: 2 },
          }),
        ),
      readFileSync(path, 'utf8'),
    );
    writeFileSync(path, text);
  }

  private write(
    path: string,
    source: string,
    module: ReturnType<typeof parseModule>,
  ): void {
    const quote =
      (source.match(/"/g)?.length ?? 0) > (source.match(/'/g)?.length ?? 0)
        ? 'double'
        : 'single';
    writeFileSync(
      path,
      generateCode(module, {
        format: { quote, objectCurlySpacing: true },
      }).code.trimEnd() + '\n',
    );
  }

  private relative(path: string, directory: string): string {
    return relative(dirname(path), directory);
  }
}
