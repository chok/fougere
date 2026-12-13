import { addressOf, anchoredDeps, subjectKeyOf, getPresenterFields, type CollectorEntry, type EntityEntry, type HandlerEntry, type PresenterEntry, type ProviderEntry, type SeedEntry, type Extended, viewIn, viewsOf, isExtension, type ExtensionEntry } from '@fougere/core/descriptor';
import type { ErrorCode } from '@fougere/core';
import { basename } from 'node:path';
import { ANONYMOUS_SCHEMA_NAME, type SchemaView } from '@fougere/schema';
import { lowerFirst } from '@fougere/schema';
import { loadModule, loadOnce, record } from './run.js';
import { loadClass, loadDefault, isEntityClass } from './project.js';
import { depsOf } from './deps.js';
import { readOperations } from './operations.js';
import { readFields } from './fields.js';
import { parseRefusals, parseDeclaredAnswers } from './handler-parser.js';
import { parseAbstract, parseGenerics } from './Abstract.js';
import { extendedBy } from './heritage.js';
import { parseImplements } from './Implemented.js';

export async function toProvider(filePath: string): Promise<ProviderEntry> {
  const ctor = await loadClass(filePath);
  const name = ctor.name;
  const { deps, ...built } = await askedBy(filePath);

  const stated = await parseImplements(filePath);
  const ports = [
    ...stated.filter((one) => one.isClass).map((one) => one.name),
    ...(built.extends ? [subjectKeyOf(...built.extends.map((one) => one.name) as [string, ...string[]])] : []),
  ];

  for (const { name: port, partial } of stated.filter((one) => one.isClass && !deps.includes(one.name))) {
    record({
      severity: 'warning',
      code: 'port-implemented-not-extended',
      filePath,
      subject: name,
      message: partial
        ? `${name} implements Partial<${port}> but takes no ${port}, so it stands in front of nothing. `
          + `To wrap it, take it: constructor(private inner: ${port}).`
        : `${name} implements ${port}, so it is not used for ${port}. Write \`class ${name} extends ${port}\`, `
          + `or take it — constructor(private inner: ${port}) — to stand in front of it.`,
    });
  }
  const links = ports.filter((port) => deps.includes(port));
  const answers = links.some((link) => link.includes('<')) ? Object.fromEntries(await parseDeclaredAnswers(filePath)) : {};
  const errors = links.length > 0 ? await errorsOf(filePath, name) : {};

  const generics = await parseGenerics(filePath);

  return {
    name,
    ctor,
    deps,
    ...built.extends ? { extends: built.extends } : {},
    filePath,
    ...(await parseAbstract(filePath) ? { abstract: true as const } : {}),
    ...(generics.length > 0 ? { generics } : {}),
    ...(links.length > 0 ? { implements: links } : {}),
    ...(Object.keys(answers).length > 0 ? { answers } : {}),
    ...errors,
  };
}

/** An extension file: a module stating `up`, `down` or `state`. */
export async function toExtensionEntry(filePath: string): Promise<ExtensionEntry | null> {
  const exported = await loadDefault(filePath);
  if (typeof exported !== 'object' || exported === null) return null;

  if (!isExtension(exported)) return null;

  return {
    name: typeof exported.name === 'string' ? exported.name : basename(filePath).replace(/\.[^.]+$/, ''),
    extension: exported,
    filePath,
  };
}

export async function toEntityEntry(filePath: string): Promise<EntityEntry | null> {
  const exported = (await loadOnce(filePath)).default;
  if (!isEntityClass(exported)) return null;
  const runtimeName = (exported as { name?: string }).name;
  const declaredName = runtimeName && runtimeName !== ANONYMOUS_SCHEMA_NAME
    ? runtimeName
    : basename(filePath).replace(/\.[^.]+$/, '');
  const name = lowerFirst(declaredName);

  return { name, entityClass: exported, filePath };
}

export async function toHandlerEntry(
  filePath: string,
  collectorTypeNames: Set<string>,
  explicitInputs: ReadonlySet<string>,
  projectRoot?: string,
  surface?: string,
): Promise<HandlerEntry> {
  const mod = await loadModule(filePath);
  const written = mod.default;
  if (typeof written !== 'function' || !written.prototype)
    throw new Error(`${filePath}: default export is not a class`);
  const ctor = written;

  const address = addressOf(ctor.name);
  const operations = await readOperations(filePath, ctor.name, collectorTypeNames, explicitInputs, projectRoot);
  const built = await askedBy(filePath, projectRoot);
  const view = built.extends && viewIn(built.extends);

  return {
    name: lowerFirst(ctor.name),
    address,
    ctor: ctor as ProviderEntry['ctor'],
    operations,
    ...built,
    filePath,
    outputOverride: view as unknown as SchemaView | undefined,
    surface,
  };
}

function toSeedEntityName(fileName: string): string {
  const base = fileName.replace(/\.seed\.(ts|js)$/, '').replace(/\.(ts|js)$/, '');

  return lowerFirst(base);
}

export async function toSeedEntry(filePath: string): Promise<SeedEntry | null> {
  const data = await loadDefault(filePath);
  if (Array.isArray(data) || typeof data === 'function') {
    const fileName = filePath.split('/').pop()!;

    return { entityName: toSeedEntityName(fileName), data: data as SeedEntry['data'], filePath };
  }

  return null;
}

export async function toPresenterEntry(filePath: string): Promise<PresenterEntry> {
  const ctor = await loadClass(filePath);
  const built = await askedBy(filePath);
  const target = subjectOf(built, filePath);
  const entityName = lowerFirst(target.name);
  const fields = getPresenterFields(ctor);

  let fieldMeta: PresenterEntry['fieldMeta'] = [];
  try {
    const computed = await readFields(filePath);
    fieldMeta = computed.map(({ meta }) => meta);

    for (const { rows, meta: { name } } of computed) {
      if (rows && Array.isArray(rows.type)) continue;
      record({
        severity: 'blocking',
        code: 'presenter-field-not-page',
        filePath,
        subject: `${(ctor as { name?: string }).name ?? 'Presenter'}.${name}`,
        message: `${name}(${rows ? `${rows.name}: ${rows.raw}` : ''}) is a computed `
          + `field: it receives all the rows of a page and returns one value per row. Declare `
          + `${name}(${rows?.name ?? 'rows'}: ${target.name}[]) `
          + `and return an array of the same length.`,
      });
    }
  } catch { /* parse failure — fall back to untyped */ }

  return { entityName, ctor, fields, fieldMeta, views: viewsOf(ctor), ...built, filePath };
}

export async function toCollectorEntry(filePath: string): Promise<CollectorEntry> {
  const ctor = await loadClass(filePath);
  const built = await askedBy(filePath);
  const typeName = lowerFirst(subjectOf(built, filePath).name);

  return { typeName, ctor, ...built, filePath, ...await errorsOf(filePath, ctor.name) };
}

/** What each method of a class refuses, by the method's name. */
async function errorsOf(filePath: string, className: string): Promise<Pick<CollectorEntry, 'errors'>> {
  const walked = await parseRefusals(filePath, (name) => name.startsWith(`${className}.`)).catch(() => new Map<string, ErrorCode[]>());
  const errors = Object.fromEntries([...walked].map(([name, codes]) => [name.slice(className.length + 1), codes] as const).sort());

  return walked.size > 0 ? { errors } : {};
}

interface Asked {
  deps: string[];
  extends?: Extended;
}

/** What the class of a file asks for, and what it is built on. */
async function askedBy(filePath: string, projectRoot?: string): Promise<Asked> {
  const extended = await extendedBy(filePath, projectRoot);
  const { deps, named } = await depsOf(filePath);

  return { deps: anchoredDeps(deps, [...(extended?.slice(1) ?? []), ...named]), ...(extended ? { extends: extended } : {}) };
}

/** What a collector or a presenter is built on it for. */
function subjectOf({ extends: extended }: Asked, filePath: string): Extended[number] {
  const [, subject] = extended ?? [];
  if (!subject) throw new Error(`${filePath}: what this class is built on it for is not a class its file exports.`);

  return subject;
}
