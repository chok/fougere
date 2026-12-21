/** The scan, written as the STATEMENT an author would have written. */
import type { ScanResult } from '@fougere/core';
import { lowerFirst, type SchemaView, type TypeNode } from '@fougere/schema';
import { nameOf, refusalOf, type Dependency, type Extended, type FrondDescriptor, type PresenterEntry } from '@fougere/core/descriptor';
import { frondConfigFileIn } from '@fougere/core/node';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

import type { Aliases } from './Aliases.js';
import { lit, namedRef, operationsOf, paramsText, schemaRef, type Live } from './Live.js';
import { originOf } from './valueNamed.js';

function specifierOf(filePath: string, frond: FrondDescriptor | undefined, outFile: string | undefined): string {
  if (outFile) {
    const path = relative(dirname(outFile), filePath).replace(/\.tsx?$/, '.js');

    return path.startsWith('.') ? path : `./${path}`;
  }
  if (!frond) return filePath;
  const inside = relative(frond.source.path, filePath).replace(/\.tsx?$/, '.js');

  return `${frond.source.package}/${inside}`;
}

/** The package a file belongs to, read off the nearest `package.json`. */
function packageOf(filePath: string): string | undefined {
  for (let directory = dirname(filePath); ; directory = dirname(directory)) {
    const manifest = join(directory, 'package.json');
    if (existsSync(manifest)) return (JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string }).name;
    if (dirname(directory) === directory) return undefined;
  }
}

class Imports implements Aliases {
  private readonly byPath = new Map<string, string>();
  private readonly byValue = new Map<Live, string>();
  private readonly byClassName = new Map<string, Live>();
  private readonly lines: string[] = [];
  private readonly writers = new Map<string, Set<string>>();
  private frondOfFile = new Map<string, FrondDescriptor>();

  private readonly declaredIn = new Map<string, Map<string, string>>();

  constructor(private readonly root: string, private readonly outFile?: string) {}

  filesOf(frond: FrondDescriptor): string {
    const declared = [...(this.declaredIn.get(frond.name) ?? [])];

    return declared.length ? `files: [${declared.map(([alias, path]) => `[${alias}, ${JSON.stringify(relative(this.root, path))}]`).join(', ')}]` : '';
  }

  default(filePath: string, frond: FrondDescriptor, value?: Live): string {
    this.frondOfFile.set(filePath, frond);
    const declared = this.declaredIn.get(frond.name) ?? new Map<string, string>();
    this.declaredIn.set(frond.name, declared);
    const known = this.byPath.get(filePath);
    if (known) {
      declared.set(known, filePath);
      if (value) this.remember(value, known);

      return known;
    }
    const alias = `_${this.byPath.size}`;
    this.lines.push(`import ${alias} from '${specifierOf(filePath, frond, this.outFile)}';`);
    this.byPath.set(filePath, alias);
    declared.set(alias, filePath);
    if (value) this.remember(value, alias);

    return alias;
  }

  /** A term a `vocabulary/` file exports by name. */
  term(filePath: string, frond: FrondDescriptor, name: string): string {
    const alias = `_${this.byPath.size}_${name}`;
    this.lines.push(`import { ${name} as ${alias} } from '${specifierOf(filePath, frond, this.outFile)}';`);
    this.byPath.set(`${filePath}#${name}`, alias);

    return alias;
  }

  /** A view a handler declares beside itself — `PostPublic` is exported by name. */
  named(value: Live, filePath: string, name: string): string {
    const known = this.byValue.get(value);
    if (known) return known;
    const alias = `_${this.byPath.size}_${name}`;
    if (this.isOutside(filePath)) {
      const exported = name === 'default' ? (value as { name: string }).name : name;
      this.lines.push(`import { ${exported} as ${alias} } from '${packageOf(filePath)}';`);
      this.remember(value, alias);

      return alias;
    }
    const frond = this.frondOfFile.get(filePath)
      ?? [...this.frondOfFile.values()].find((one) => filePath.startsWith(`${one.source.path}/`));
    this.lines.push(`import ${name === 'default' ? alias : `{ ${name} as ${alias} }`} from '${specifierOf(filePath, frond, this.outFile)}';`);
    this.remember(value, alias);

    return alias;
  }

  /** A file of an installed package, reached by the package's name. */
  private isOutside(filePath: string): boolean {
    return relative(this.root, filePath).startsWith('..') || filePath.includes('/node_modules/');
  }

  typeWriter(type: TypeNode, args: string): string {
    const origin = originOf(type);
    const from = origin && this.isOutside(origin.filePath) ? packageOf(origin.filePath) : undefined;
    if (!origin || !from || (origin.called && !args)) return `{ of: ${JSON.stringify(type.of)}, args: [${args}] }`;
    this.imported(origin.name, from);

    return origin.called ? `${origin.name}(${args})` : origin.name;
  }

  imported(name: string, from: string): string {
    this.writers.set(from, (this.writers.get(from) ?? new Set<string>()).add(name));

    return name;
  }

  aliasOf(value: Live): string | undefined { return this.byValue.get(value); }
  classNamed(name: string): Live | undefined { return this.byClassName.get(name); }

  private remember(value: Live, alias: string): void {
    this.byValue.set(value, alias);
    const name = (value as { name?: string }).name;
    if (name) this.byClassName.set(name, value);
  }

  render(): string {
    const writers = [...this.writers].map(([from, names]) => `import { ${[...names].sort().join(', ')} } from '${from}';`);

    return [...writers, ...this.lines].join('\n');
  }
}

/** `['Repository', _0]`: the type and its arguments, an entity among them imported. */
function dependencyText(dependency: SchemaView | Dependency, filePath: string, imports: Aliases): string {
  if (typeof dependency === 'string') return lit(dependency);
  if (typeof dependency === 'function') return namedRef(dependency, filePath, imports);

  return `[${(dependency as readonly (SchemaView | Dependency)[]).map((one) => dependencyText(one, filePath, imports)).join(', ')}]`;
}

function subject(alias: string, { asks, filePath }: { asks: readonly Dependency[]; filePath: string }, imports: Aliases, ...extra: string[]): string {
  const parts = [
    ...(asks.length ? [`deps: [${asks.map((one) => dependencyText(one, filePath, imports)).join(', ')}]`] : []),
    ...extra.filter(Boolean),
  ];

  return parts.length ? `{ ctor: ${alias}, ${parts.join(', ')} }` : alias;
}

/** `extends: [Collect, _1]`, what a class is built on. */
const extendsOf = (entry: { extends?: Extended; filePath: string }, imports: Aliases): string =>
  (entry.extends ? `extends: [${entry.extends.map((one) => schemaRef(one as unknown as SchemaView, entry.filePath, imports)).join(', ')}]` : '');

function fieldMetaOf(presenter: PresenterEntry, imports: Aliases): string {
  const typed = presenter.fieldMeta.filter((meta) => Object.keys(meta).length > 1).map(({ params = {}, ...meta }) => {
    const members = Object.entries(meta).filter(([, value]) => value !== undefined).map(([member, value]) => `${member}: ${JSON.stringify(value)}`);
    const asked = Object.keys(params).length > 0 ? [`params: ${paramsText(params, presenter.filePath, imports)}`] : [];

    return `{ ${[...members, ...asked].join(', ')} }`;
  });

  return typed.length ? `fieldMeta: [${typed.join(', ')}]` : '';
}

function frondOf(frond: FrondDescriptor, imports: Imports): string {
  const list = (items: string[]): string => `[${items.join(', ')}]`;
  const members: string[] = [];

  if (frond.entities.length) {
    members.push(`entities: ${list(frond.entities.map((e) => {
      const alias = imports.default(e.filePath, frond, e.entityClass as Live);

      return e.name === lowerFirst(e.entityClass.name) ? alias : `{ entity: ${alias}, name: ${JSON.stringify(e.name)} }`;
    }))}`);
  }
  if (frond.handlers.length) {
    members.push(`handlers: ${list(frond.handlers.map((h) => subject(
      imports.default(h.filePath, frond, h.ctor as Live),
      h,
      imports,
      extendsOf(h, imports),
      h.surface ? `surface: ${JSON.stringify(h.surface)}` : '',
      h.operations.size ? `operations: ${operationsOf(h.operations, h.filePath, imports, '      ')}` : '',
    )))}`);
  }
  if (frond.presenters.length) {
    members.push(`presenters: ${list(frond.presenters.map((p) => subject(imports.default(p.filePath, frond), p, imports, extendsOf(p, imports), fieldMetaOf(p, imports))))}`);
  }
  if (frond.collectors.length) {
    members.push(`collectors: ${list(frond.collectors.map((c) => subject(
      imports.default(c.filePath, frond),
      c,
      imports,
      extendsOf(c, imports),
      c.errors ? `errors: ${JSON.stringify(c.errors)}` : '',
    )))}`);
  }
  if (frond.providers.length) {
    members.push(`providers: ${list(frond.providers.map((p) => subject(
      imports.default(p.filePath, frond, p.ctor as Live),
      p,
      imports,
      extendsOf(p, imports),
      `name: ${JSON.stringify(nameOf(p))}`,
      p.abstract ? 'abstract: true' : '',
      p.generics ? `generics: ${JSON.stringify(p.generics)}` : '',
      p.implements?.length ? `implements: ${JSON.stringify(p.implements)}` : '',
      p.answers ? `answers: ${JSON.stringify(p.answers)}` : '',
      p.errors ? `errors: ${JSON.stringify(p.errors)}` : '',
    )))}`);
  }
  if (frond.extensions?.length) {
    members.push(`extensions: ${list(frond.extensions.map((e) => {
      const alias = imports.default(e.filePath, frond);

      return typeof e.extension.name === 'string' ? alias : `{ ...${alias}, name: ${JSON.stringify(e.name)} }`;
    }))}`);
  }
  if (frond.seeds.length) {
    members.push(`seeds: ${list(frond.seeds.map((s) =>
      `{ entityName: ${JSON.stringify(s.entityName)}, data: ${imports.default(s.filePath, frond)} }`))}`);
  }
  const config = frondConfigFileIn(frond.source.path);
  if (config) members.push(`config: ${imports.default(config, frond)}`);

  const scope = (frond.source.package as string | undefined)?.split('/')[0];
  if (scope) members.push(`scope: ${JSON.stringify(scope)}`);
  const files = imports.filesOf(frond);
  if (files) members.push(files);

  return `  frond(${JSON.stringify(frond.name)}, {\n    ${members.join(',\n    ')},\n  })`;
}

const UNDECIDED = new Set(['input-contract-ambiguous', 'output-contract-ambiguous', 'fact-contract-ambiguous', 'answer-unmasked']);

/** The scan as the `fronds.ts` an author would write: one `frond()` call per frond. */
export function emitAppOptions(scan: ScanResult, options: { outFile?: string } = {}): string {
  const undecided = refusalOf(scan.diagnostics.filter((one) => UNDECIDED.has(one.code)), 'operation contract(s) the scan could not decide');
  if (undecided) throw undecided;
  const imports = new Imports(scan.root, options.outFile);
  const terms = (scan.vocabulary ?? []).flatMap(({ filePath, name }) => {
    const frond = scan.fronds.find((one) => filePath.startsWith(`${one.source.path}/`));

    return frond ? [imports.term(filePath, frond, name)] : [];
  });
  for (const frond of scan.fronds) for (const e of frond.entities) imports.default(e.filePath, frond, e.entityClass as Live);
  const fronds = scan.fronds.map((f) => frondOf(f as FrondDescriptor & { source: Live }, imports));

  const names = fronds.some((one) => one.includes('ErrorCode.')) ? 'ErrorCode, frond' : 'frond';

  return [
    '// Generated by the scan — what it found, as the statement you would write.',
    '//',
    '// Classes are IMPORTED, never restated: `frond()` derives every name from them. Write',
    '// your own `fronds.ts` beside `fougere.config.ts` to state this by hand instead.',
    `import { ${names} } from '@fougere/core';`,
    imports.render(),
    '',
    `export const vocabulary = [${terms.join(', ')}];`,
    '',
    'export default [',
    ...fronds.map((one) => `${one},`),
    '];',
    '',
  ].join('\n');
}
