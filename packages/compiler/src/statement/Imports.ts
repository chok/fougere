import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import type { FrondDescriptor } from '@fougere/core/descriptor';
import { Origin } from '../program/Origin.js';

/** What the generated file imports, each value once and under one name. */
export class Imports {
  private readonly lines: string[] = [];

  /** The names taken from each package, written as they are. */
  private readonly fromPackages = new Map<string, Set<string>>();

  /** The name of each file's default export. */
  private readonly byPath = new Map<string, string>();

  private readonly byValue = new Map<object, string>();

  private readonly valuesByName = new Map<string, object>();

  private readonly frondOf = new Map<string, FrondDescriptor>();

  /** The files of each frond, by the name they are imported under. */
  private readonly filesOf = new Map<string, Map<string, string>>();

  /** How many names it gave. */
  private count = 0;

  constructor(
    private readonly root: string,
    /** The file being written, which its imports are relative to; a package path when there is none. */
    private readonly outFile?: string,
  ) {}

  /** The default export of a file of a frond, which `value` is when it is known. */
  default(filePath: string, frond: FrondDescriptor, value?: object): string {
    const name = this.byPath.get(filePath) ?? this.write(filePath, frond);
    this.frondOf.set(filePath, frond);
    this.filesOf.set(
      frond.name,
      (this.filesOf.get(frond.name) ?? new Map<string, string>()).set(name, filePath),
    );
    this.byPath.set(filePath, name);
    if (value) this.registerName(value, name);

    return name;
  }

  /** A term a `vocabulary/` file exports by name. */
  term(filePath: string, frond: FrondDescriptor, exportName: string): string {
    return this.write(filePath, frond, exportName);
  }

  /** A view a handler declares beside itself, exported by name. */
  byName(value: object, filePath: string, exportName: string): string {
    const known = this.byValue.get(value);
    if (known) return known;
    const name = this.isOutside(filePath)
      ? this.writeFromPackage(
          filePath,
          exportName === 'default' ? (value as { name: string }).name : exportName,
          exportName,
        )
      : this.write(
          filePath,
          this.frondContaining(filePath),
          exportName === 'default' ? undefined : exportName,
          exportName,
        );
    this.registerName(value, name);

    return name;
  }

  /** A name of a package, written as it is. */
  fromPackage(name: string, from: string): string {
    this.fromPackages.set(
      from,
      (this.fromPackages.get(from) ?? new Set<string>()).add(name),
    );

    return name;
  }

  /** The package the function behind a type comes from, `undefined` for one of the project. */
  packageFactoryOf(
    type: object,
  ): { name: string; from: string; isCall: boolean } | undefined {
    const origin = Origin.for(type);
    const from =
      origin && this.isOutside(origin.filePath)
        ? this.packageOf(origin.filePath)
        : undefined;

    return origin && from
      ? { name: origin.name, from, isCall: origin.isCallResult }
      : undefined;
  }

  nameOf(value: object): string | undefined {
    return this.byValue.get(value);
  }

  /** The value imported from a class of this name. */
  valueOf(name: string): object | undefined {
    return this.valuesByName.get(name);
  }

  /** Which file each name of a frond comes from, so a refusal still says it. */
  files(frond: FrondDescriptor): string {
    const entries = [...(this.filesOf.get(frond.name) ?? [])].map(
      ([name, path]) => `[${name}, ${JSON.stringify(relative(this.root, path))}]`,
    );

    return entries.length > 0 ? `files: [${entries.join(', ')}]` : '';
  }

  render(): string {
    const packages = [...this.fromPackages].map(
      ([from, names]) => `import { ${[...names].sort().join(', ')} } from '${from}';`,
    );

    return [...packages, ...this.lines].join('\n');
  }

  private write(
    filePath: string,
    frond: FrondDescriptor | undefined,
    exportName?: string,
    suffix = exportName,
  ): string {
    const name = this.nextName(suffix);
    this.lines.push(
      `import ${exportName ? `{ ${exportName} as ${name} }` : name} from '${this.specifierOf(filePath, frond)}';`,
    );

    return name;
  }

  private writeFromPackage(filePath: string, exportName: string, suffix: string): string {
    const name = this.nextName(suffix);
    this.lines.push(
      `import { ${exportName} as ${name} } from '${this.packageOf(filePath)}';`,
    );

    return name;
  }

  private nextName(suffix?: string): string {
    return `_${this.count++}${suffix ? `_${suffix}` : ''}`;
  }

  private registerName(value: object, name: string): void {
    this.byValue.set(value, name);
    const { name: className } = value as { name?: string };
    if (className) this.valuesByName.set(className, value);
  }

  private frondContaining(filePath: string): FrondDescriptor | undefined {
    return (
      this.frondOf.get(filePath) ??
      [...this.frondOf.values()].find((frond) =>
        filePath.startsWith(`${frond.source.path}/`),
      )
    );
  }

  private specifierOf(filePath: string, frond: FrondDescriptor | undefined): string {
    const asModule = (path: string): string => path.replace(/\.tsx?$/, '.js');
    if (this.outFile) {
      const path = asModule(relative(dirname(this.outFile), filePath));

      return path.startsWith('.') ? path : `./${path}`;
    }

    return frond
      ? `${frond.source.package}/${asModule(relative(frond.source.path, filePath))}`
      : filePath;
  }

  /** A file of an installed package, reached by the package's name. */
  private isOutside(filePath: string): boolean {
    return (
      relative(this.root, filePath).startsWith('..') ||
      filePath.includes('/node_modules/')
    );
  }

  /** The package a file belongs to, read off the nearest `package.json`. */
  private packageOf(filePath: string): string | undefined {
    for (let directory = dirname(filePath); ; directory = dirname(directory)) {
      const manifest = join(directory, 'package.json');
      if (existsSync(manifest))
        return (JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string }).name;
      if (dirname(directory) === directory) return undefined;
    }
  }
}
