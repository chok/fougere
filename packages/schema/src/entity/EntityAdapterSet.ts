import type { Fields } from '../field/Fields.js';
import { isObject } from '../lib/utils.js';
import type { EntityAdapters } from './EntityAdapters.js';
import { SchemaError } from '../SchemaError.js';

type AdapterConfiguration = Record<string, unknown>;
type AdapterConfigurations = Record<string, AdapterConfiguration>;

export class EntityAdapterSet {
  private constructor(readonly adapters: EntityAdapters<Fields>) {}

  static readonly none = new EntityAdapterSet({});

  /** Checks an `adapters:` declaration on its two levels, adapter then field. */
  static of(adapters?: EntityAdapters<Fields>): EntityAdapterSet {
    if (!adapters) return EntityAdapterSet.none;

    if (!isObject(adapters)) {
      throw new SchemaError(
        `adapters: expected an object keyed by adapter name, got ${typeof adapters}.`,
      );
    }

    for (const [adapter, fields] of Object.entries(adapters)) {
      if (!isObject(fields)) {
        throw new SchemaError(
          `adapters.${adapter}: expected an object keyed by field name, got ${typeof fields}.`,
        );
      }
    }

    return new EntityAdapterSet(adapters);
  }

  /** Folds several into one, a later field entry replacing the earlier. */
  static merge(adapterSets: readonly EntityAdapterSet[]): EntityAdapterSet {
    const configurations: AdapterConfigurations = {};

    for (const adapterSet of adapterSets)
      for (const [adapter, configuration] of adapterSet.entries)
        configurations[adapter] = { ...configurations[adapter], ...configuration };

    return new EntityAdapterSet(configurations);
  }

  private get entries(): [string, AdapterConfiguration][] {
    return Object.entries(this.adapters);
  }

  /** Collects every field addressed, so a declaration aimed at a missing field is caught. */
  get fieldNames(): string[] {
    return [
      ...new Set(this.entries.flatMap(([, configuration]) => Object.keys(configuration))),
    ];
  }

  /** Follows a derivation — `pick`, `omit` and `rename` are one gesture. */
  rename(transform: (key: string) => string | undefined): EntityAdapterSet {
    const adapters: AdapterConfigurations = {};

    for (const [adapter, configuration] of this.entries) {
      const fields: AdapterConfiguration = {};

      for (const [key, entry] of Object.entries(configuration)) {
        const newName = transform(key);

        if (newName !== undefined) fields[newName] = entry;
      }

      if (Object.keys(fields).length) adapters[adapter] = fields;
    }

    return new EntityAdapterSet(adapters);
  }
}
