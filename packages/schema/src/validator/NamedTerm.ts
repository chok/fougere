import { Lifecycle } from '../axis/lifecycle/Lifecycle.js';
import { Generators } from '../axis/lifecycle/Generators.js';
import { Shapes } from '../axis/shape/Shape.js';
import { Boundaries } from '../axis/boundary/Boundaries.js';
import type { BoundaryRules } from '../axis/boundary/Boundary.js';
import type { Field } from '../field/Field.js';
import type { SchemaView } from '../SchemaView.js';
import { FieldValueValidator } from './FieldValueValidator.js';

type Kind = 'format' | 'generator' | 'boundary' | 'decoder' | 'encoder';

const REGISTRIES = {
  generator: Generators,
  boundary: Boundaries.aliases,
  decoder: Boundaries.decoders,
  encoder: Boundaries.encoders,
} as const;

/**
 * A name a field uses, that a project or a package must define.
 * Ex: `slug` in `text({ format: 'slug' })`.
 */
export class NamedTerm {
  constructor(
    readonly field: string,
    readonly kind: Kind,
    readonly name: string,
  ) {}

  static in(schema: SchemaView): NamedTerm[] {
    return Object.entries(schema.getFields()).flatMap(([key, field]) =>
      NamedTerm.of(field).map(([kind, name]) => new NamedTerm(key, kind, name)));
  }

  private static of(field: Field): [Kind, string][] {
    const base = Shapes.of(field.shape).base;
    const format = base?.type === 'string' ? base.format : undefined;
    const generator = Lifecycle.of(field).create?.generate;
    const boundary = field.boundary;
    const rules = typeof boundary === 'string' ? Boundaries.aliases.find(boundary) : boundary;

    return [
      ...(format === undefined ? [] : [['format', format] as [Kind, string]]),
      ...(generator === undefined ? [] : [['generator', generator] as [Kind, string]]),
      ...(typeof boundary === 'string' ? [['boundary', boundary] as [Kind, string]] : []),
      ...NamedTerm.codecsOf(rules),
    ];
  }

  private static codecsOf(rules: BoundaryRules | undefined): [Kind, string][] {
    return [
      ...(typeof rules?.in === 'object' ? [['decoder', rules.in.decode] as [Kind, string]] : []),
      ...(typeof rules?.out === 'object' ? [['encoder', rules.out.encode] as [Kind, string]] : []),
    ];
  }

  isRegistered(): boolean {
    return this.kind === 'format'
      ? FieldValueValidator.answers(this.name)
      : REGISTRIES[this.kind].find(this.name) !== undefined;
  }
}
