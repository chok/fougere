import { ConfigEntry } from '../ConfigEntry.js';
import {
  isFrondDescriptor,
  type FrondDescriptor,
} from '../descriptor/FrondDescriptor.js';
import type { FrondAttributes, FrondEntries, FrondEntry } from './FrondEntries.js';
import { FrondKey } from './FrondKey.js';

/** One entry of `fronds:`, read whole. */
export interface FrondSetting {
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

/** A module the host imports for the config, and the entry that named it. */
export interface NamedModule {
  key: string;
  /** The entry that named it — its own key, or a frond that extends it. */
  path: string;
  value?: string;
}

/**
 * What the config says of the fronds of an app.
 * Ex: `new FrondSettings({ cart: { extends: 'shop' } }).all` is `[{ key: 'cart', extends: 'shop', path: 'shop.cart' }]`.
 */
export class FrondSettings {
  /** The ones inheriting from nothing first. */
  readonly all: readonly FrondSetting[];

  constructor(entries: FrondEntries = {}) {
    const settings = Object.entries(entries).flatMap(([key, entry]) =>
      entry === undefined ? [] : [FrondSettings.read(key, entry)],
    );

    this.all = [
      ...settings.filter((one) => one.extends === undefined),
      ...settings.filter((one) => one.extends !== undefined),
    ];
  }

  /**
   * The modules a host imports, each once: every module key, and every package an `extends` names.
   * Ex: `admin: { extends: '@fougere/admin' }` imports '@fougere/admin' with no entry of its own.
   */
  get modules(): NamedModule[] {
    const modules = new Map<string, NamedModule>(
      this.all
        .filter(
          ({ key, descriptor }) =>
            descriptor === undefined && new FrondKey(key).isModule(),
        )
        .map(({ key, path, value }) => [
          key,
          { key, path, ...(value === undefined ? {} : { value }) },
        ]),
    );

    for (const { key, extends: extended } of this.all) {
      if (extended === undefined || !new FrondKey(extended).isModule()) continue;
      if (!new FrondKey(extended).isPackage()) {
        new ConfigEntry(`fronds.${key}`).refuse(
          'frond-extends-file',
          `The entry '${key}' extends '${extended}', a file. ` +
            'extends names a frond of the project or an installed package.',
        );
      }
      if (!modules.has(extended)) modules.set(extended, { key: extended, path: key });
    }

    return [...modules.values()];
  }

  /**
   * The fronds a process loads out of the project's: the ones it runs, and the ones they extend, whose code they take.
   * Ex: `only: ['blgo']` refuses, naming the fronds the project has.
   */
  loaded<Frond extends { name: string }>(
    fronds: readonly Frond[],
    only: readonly string[] | undefined,
  ): Frond[] {
    if (only === undefined) return [...fronds];

    const names = fronds.map((frond) => frond.name);
    const missing = only.filter((name) => !names.includes(name));
    if (missing.length > 0) {
      new ConfigEntry('processes').refuse(
        'process-frond-unknown',
        `This process runs ${missing.map((name) => `'${name}'`).join(', ')}, ` +
          `which the project has no frond for. It has ${names.map((name) => `'${name}'`).join(', ') || 'none'}.`,
      );
    }
    const extended = this.all
      .filter(({ key }) => only.includes(key))
      .map((setting) => setting.extends);

    return fronds.filter(({ name }) => only.includes(name) || extended.includes(name));
  }

  private static read(key: string, entry: FrondEntry): FrondSetting {
    const isModule = new FrondKey(key).isModule();
    const { extends: extended, options } = FrondSettings.attributesOf(entry, key);
    if (!isModule && options !== undefined) {
      const module =
        extended !== undefined && new FrondKey(extended).isModule()
          ? `'${extended}'`
          : 'the module it names';
      new ConfigEntry(`fronds.${key}`).refuse(
        'frond-options-misplaced',
        `The entry '${key}' carries options, which a module takes, not a frond. ` +
          `Write them on ${module}: '${extended ?? '<module>'}': { options: '${options}' }.`,
      );
    }

    return {
      key,
      path: extended === undefined ? key : `${extended}.${key}`,
      ...(extended === undefined ? {} : { extends: extended }),
      ...(options === undefined ? {} : { value: options }),
      ...(isFrondDescriptor(entry) ? { descriptor: entry } : {}),
    };
  }

  private static attributesOf(entry: FrondEntry, key: string): FrondAttributes {
    if (typeof entry === 'string') {
      new ConfigEntry(`fronds.${key}`).refuse(
        'frond-entry-string',
        `The entry '${key}' is a string. ${
          new FrondKey(key).isModule()
            ? `Write '${key}': { options: '${entry}' }.`
            : 'Where a frond answers is written under processes:.'
        }`,
      );
    }

    return isFrondDescriptor(entry) ? {} : entry;
  }
}
