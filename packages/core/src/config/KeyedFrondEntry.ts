import { statesModule, statesPackage, type FrondAttributes, type FrondEntry, type FrondEntries } from './FrondEntries.js';
import { ConfigEntry } from '../ConfigEntry.js';
import { isFrondDescriptor, type FrondDescriptor } from '../descriptor/FrondDescriptor.js';

/** One entry of the config, read whole. */
export interface KeyedFrondEntry {
  /** The key as written — a frond name, or a module specifier. */
  key: string;
  /** The frond it inherits code from, absent when it names none. */
  extends?: string;
  /** The entry that named it, for a refusal that says where to look. */
  path: string;
  /** What the host hands a module when it imports it. */
  value?: string;
  /** The frond the config built in place, which the host installs like one it scanned. */
  descriptor?: FrondDescriptor;
}

function attributesOf(entry: FrondEntry, key: string): FrondAttributes {
  if (typeof entry === 'string') {
    const written = statesModule(key)
      ? `Write '${key}': { options: '${entry}' }.`
      : `Where a frond answers is written under processes:.`;
    new ConfigEntry(`fronds.${key}`).refuse('frond-entry-string', `The entry '${key}' is a string. ${written}`);
  }

  return isFrondDescriptor(entry) ? {} : entry;
}

/**
 * The fronds a process loads out of the project's: the ones it runs, and the ones they extend, whose code they take.
 * Ex: `only: ['blgo']` refuses, naming the fronds the project has.
 */
export function loadedFronds<Frond extends { name: string }>(
  fronds: readonly Frond[],
  only: readonly string[] | undefined,
  entries: FrondEntries | undefined,
): Frond[] {
  if (only === undefined) return [...fronds];

  const names = fronds.map((frond) => frond.name);
  const missing = only.filter((name) => !names.includes(name));
  if (missing.length > 0) {
    new ConfigEntry('processes').refuse('process-frond-unknown', `This process runs ${missing.map((name) => `'${name}'`).join(', ')}, `
      + `which the project has no frond for. It has ${names.map((name) => `'${name}'`).join(', ') || 'none'}.`);
  }
  const extended = keyedFrondEntries(entries)
    .filter((entry) => entry.extends !== undefined && only.includes(entry.key))
    .map((entry) => entry.extends as string);

  return fronds.filter((frond) => only.includes(frond.name) || extended.includes(frond.name));
}

/** Every frond the config states, the ones inheriting from nothing first. */
export function keyedFrondEntries(fronds: FrondEntries | undefined): KeyedFrondEntry[] {
  const entries = Object.entries(fronds ?? {}) as [string, FrondEntry | undefined][];

  const read = ([key, value]: [string, FrondEntry | undefined]): KeyedFrondEntry | undefined => {
    if (value === undefined) return undefined;

    const attributes = attributesOf(value, key);
    const above = attributes.extends;
    if (!statesModule(key) && attributes.options !== undefined) {
      const module = above !== undefined && statesModule(above) ? `'${above}'` : 'the module it names';
      new ConfigEntry(`fronds.${key}`).refuse('frond-options-misplaced', `The entry '${key}' carries options, which a module takes, not a frond. `
        + `Write them on ${module}: '${above ?? '<module>'}': { options: '${attributes.options}' }.`);
    }
    const carries = statesModule(key) ? attributes.options : undefined;

    return {
      key,
      path: above !== undefined ? `${above}.${key}` : key,
      ...(above !== undefined ? { extends: above } : {}),
      ...(carries !== undefined ? { value: carries } : {}),
      ...(isFrondDescriptor(value) ? { descriptor: value } : {}),
    };
  };

  const stands = (one: KeyedFrondEntry | undefined): one is KeyedFrondEntry => one !== undefined;
  const all = entries.map(read).filter(stands);

  return [...all.filter((one) => one.extends === undefined), ...all.filter((one) => one.extends !== undefined)];
}

/** A module the host imports for the config, and the entry that named it. */
export interface NamedModule {
  key: string;
  /** The entry that named it — its own key, or a frond that extends it. */
  path: string;
  value?: string;
}

/**
 * The modules a host imports for the config, each once: every module key, and every package an `extends` names.
 * Ex: `admin: { extends: '@fougere/admin/frond' }` imports '@fougere/admin/frond' with no entry of its own.
 */
export function namedModules(fronds: FrondEntries | undefined): NamedModule[] {
  const entries = keyedFrondEntries(fronds);
  const written: NamedModule[] = entries
    .filter((entry) => entry.descriptor === undefined && statesModule(entry.key))
    .map((entry) => ({ key: entry.key, path: entry.path, ...(entry.value !== undefined ? { value: entry.value } : {}) }));
  const named = new Map(written.map((module) => [module.key, module]));

  for (const entry of entries) {
    if (entry.extends === undefined || !statesModule(entry.extends)) continue;
    if (!statesPackage(entry.extends)) {
      new ConfigEntry(`fronds.${entry.key}`).refuse('frond-extends-file', `The entry '${entry.key}' extends '${entry.extends}', a file. `
        + 'extends names a frond of the project or an installed package.');
    }
    if (!named.has(entry.extends)) named.set(entry.extends, { key: entry.extends, path: entry.key });
  }

  return [...named.values()];
}
