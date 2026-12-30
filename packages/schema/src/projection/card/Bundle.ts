import type { Resolver } from '../../axis/Resolver.js';
import type { Entity } from '../../entity/Entity.js';
import { lowerFirst } from '../../lib/utils.js';
import type { SchemaView } from '../../SchemaView.js';
import { Card } from './Card.js';
import type { SchemaBundle } from './SchemaBundle.js';
import type { SchemaDescriptor } from './SchemaDescriptor.js';
import type { Diff } from './Diff.js';
import type { SetDiff } from './SetDiff.js';
import type { SetDiffOptions } from './SetDiffOptions.js';
import { SchemaError } from '../../SchemaError.js';
import { ENVELOPE } from './Envelope.js';

type SchemaSet = Record<string, SchemaView> | SchemaView[];

/**
 * The cards of several entities, to send or to compare.
 * Ex: `Bundle.fromSchemas([User, Post])`.
 */
export class Bundle {
  private constructor(readonly descriptor: SchemaBundle) {}

  static fromSchemas(schemas: SchemaSet): Bundle {
    const definitions: Record<string, SchemaDescriptor> = {};
    const schemaOfKey = new Map<string, string>();
    const entries = Array.isArray(schemas)
      ? schemas.map((schema) => ({ name: Card.titleOf(schema), schema }))
      : Object.entries(schemas).map(([name, schema]) => ({ name, schema }));

    for (const entry of entries) {
      const key = lowerFirst(entry.name);
      const previous = schemaOfKey.get(key);
      if (previous !== undefined) {
        throw new SchemaError(
          `Two schemas are registered as '${key}' ('${previous}' and '${entry.name}'). Rename one.`,
        );
      }
      schemaOfKey.set(key, entry.name);
      definitions[key] = Card.fromSchema(entry.schema, key).descriptor;
    }

    return new Bundle({
      $defs: definitions,
      ...ENVELOPE,
    });
  }

  static fromDescriptor(descriptor: SchemaBundle): Bundle {
    return new Bundle(descriptor);
  }

  toSchemas(): Record<string, SchemaView> {
    const byName: Record<string, Entity> = {};
    const resolve: Resolver = (name) => byName[name.toLowerCase()];
    const schemas: Record<string, SchemaView> = {};
    for (const [name, descriptor] of Object.entries(this.descriptor.$defs)) {
      const schema = Card.fromDescriptor(descriptor).toSchema(resolve, name);
      byName[name.toLowerCase()] = schema;
      schemas[name] = schema;
    }

    return schemas;
  }

  diff(other: Bundle, options: SetDiffOptions = {}): SetDiff {
    const before = this.descriptor.$defs ?? {};
    const after = other.descriptor.$defs ?? {};
    const entities: Record<string, Diff> = {};
    for (const [name, descriptor] of Object.entries(before)) {
      const target = Object.hasOwn(after, name) ? after[name] : undefined;
      if (target === undefined) continue;
      const diff = Card.fromDescriptor(descriptor).diff(
        Card.fromDescriptor(target),
        { renamed: options.renamed?.[name] ?? {} },
      );
      if (diff.changes.length > 0 || diff.ambiguous.length > 0) entities[name] = diff;
    }

    return {
      entitiesAdded: Object.keys(after).filter((name) => !Object.hasOwn(before, name)),
      entitiesRemoved: Object.keys(before).filter((name) => !Object.hasOwn(after, name)),
      entities,
    };
  }
}
