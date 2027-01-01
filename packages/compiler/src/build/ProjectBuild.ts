import ts from '@typescript/typescript6';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import {
  FrondSettings,
  Conventions,
  type FougereConfig,
  type ScanResult,
} from '@fougere/core';
import { BUILD, Project } from '@fougere/core/node';
import { Statement } from '../statement/Statement.js';

export interface Compiled {
  out: string;
  /** Each file written, relative to `out`. */
  files: string[];
}

/** The project as JavaScript — what `fougere serve` starts with Node alone. */
export class ProjectBuild {
  private static readonly OPTIONS: ts.CompilerOptions = {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    rewriteRelativeImportExtensions: true,
  };

  /** The module keys of `fronds:`, a package or a file of the project. */
  private readonly keys: readonly string[];

  private constructor(
    private readonly root: string,
    private readonly out: string,
    private readonly scan: ScanResult,
    private readonly aliases: Readonly<Record<string, string>>,
    config: FougereConfig,
  ) {
    this.keys = new FrondSettings(config.fronds).modules.map(({ key }) => key);
  }

  static async load(root: string, scan: ScanResult, out: string): Promise<ProjectBuild> {
    const project = new Project(root);
    const config = await project.config();

    return new ProjectBuild(
      root,
      out,
      scan,
      await project.aliases(new Conventions(config.conventions)),
      config,
    );
  }

  /** Writes the files the config and the statement reach, at the paths they had, and the two tables a start reads. */
  write(): Compiled {
    const files = [...this.sources()].map(([file, text]) => {
      const path = this.outputPath(relative(this.root, file));
      this.writeFile(
        path,
        ts.transpileModule(text, {
          fileName: file,
          compilerOptions: ProjectBuild.OPTIONS,
        }).outputText,
      );

      return path;
    });
    this.writeFile(
      BUILD.aliases,
      `${JSON.stringify(Object.fromEntries(Object.entries(this.aliases).map(([alias, dir]) => [alias, relative(this.root, dir)])), null, 2)}\n`,
    );
    this.writeFile(BUILD.modules, this.modulesText());

    return { out: this.out, files: files.sort() };
  }

  /** Every file reached from the config, the fronds and the modules of the project, with its text. */
  private sources(): Map<string, string> {
    const project = new Project(this.root);
    const statement = project.frondsFile ?? join(this.root, 'fronds.ts');
    const modules = this.keys
      .filter((key) => key.startsWith('.'))
      .map((key) => resolve(this.root, key));
    const files = new Set(
      [statement, project.configFile?.path, ...modules].filter(
        (path) => path !== undefined,
      ),
    );
    const sources = new Map<string, string>();

    for (const file of files) {
      const text =
        file === statement && !existsSync(file)
          ? new Statement(this.scan, file).render()
          : readFileSync(file, 'utf8');
      sources.set(file, text);
      for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) {
        const target = this.fileOf(fileName, file);
        if (target && !relative(this.root, target).startsWith('..')) files.add(target);
      }
    }

    return sources;
  }

  private modulesText(): string {
    const imports = this.keys.map((key) => {
      const specifier = key.startsWith('.')
        ? `./${this.outputPath(relative(this.root, resolve(this.root, key)))}`
        : key;

      return `  ${JSON.stringify(key)}: () => import(${JSON.stringify(specifier)}),`;
    });

    return ['export default {', ...imports, '};', ''].join('\n');
  }

  /** The file of the project an import names, by its path or by an alias; nothing for a package. */
  private fileOf(specifier: string, from: string): string | undefined {
    const alias = Object.keys(this.aliases)
      .sort((one, other) => other.length - one.length)
      .find((name) => specifier === name || specifier.startsWith(`${name}/`));
    const base = specifier.startsWith('.')
      ? resolve(dirname(from), specifier)
      : alias && this.aliases[alias] + specifier.slice(alias.length);
    if (!base) return undefined;
    const sources = [
      base,
      base.replace(/\.js$/, '.ts'),
      base.replace(/\.mjs$/, '.mts'),
      `${base}.ts`,
      join(base, 'index.ts'),
    ];

    return (
      sources.find((path) => path.endsWith('ts') && existsSync(path)) ??
      (existsSync(base) ? base : undefined)
    );
  }

  private outputPath(path: string): string {
    return path.replace(/\.(m?)ts$/, '.$1js');
  }

  private writeFile(path: string, text: string): void {
    const file = join(this.out, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
}
