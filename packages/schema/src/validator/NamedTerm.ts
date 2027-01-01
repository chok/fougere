import { Lifecycle } from '../axis/lifecycle/Lifecycle.js';
import { Generators } from '../axis/lifecycle/Generators.js';
import { Shapes } from '../axis/shape/Shape.js';
import { Boundaries } from '../axis/boundary/Boundaries.js';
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
      NamedTerm.namesIn(field).map(([kind, name]) => new NamedTerm(key, kind, name)));
  }

  private static namesIn(field: Field): [Kind, string][] {
    const base = Shapes.withoutNull(field.shape);
    const { boundary } = field;
    const rules = typeof boundary === 'string' ? Boundaries.aliases.find(boundary) : boundary;
    const names: Record<Kind, string | undefined> = {
      format: base?.type === 'string' ? base.format : undefined,
      generator: new Lifecycle(field).create?.generate,
      boundary: typeof boundary === 'string' ? boundary : undefined,
      decoder: typeof rules?.in === 'object' ? rules.in.decode : undefined,
      encoder: typeof rules?.out === 'object' ? rules.out.encode : undefined,
    };

    return (Object.entries(names) as [Kind, string | undefined][]).filter((entry): entry is [Kind, string] => entry[1] !== undefined);
  }

  isRegistered(): boolean {
    return this.kind === 'format'
      ? FieldValueValidator.answers(this.name)
      : REGISTRIES[this.kind].find(this.name) !== undefined;
  }
}
