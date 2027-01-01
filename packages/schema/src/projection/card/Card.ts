import type { Resolver } from '../../axis/Resolver.js';
import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';
import type { Values } from '../../field/Values.js';
import { isObject } from '../../lib/utils.js';
import { Schema } from '../../Schema.js';
import { SchemaConstraints } from '../../SchemaConstraints.js';
import type { SchemaConstructor } from '../../SchemaConstructor.js';
import type { SchemaView } from '../../SchemaView.js';
import { InputValidator } from '../../validator/InputValidator.js';
import { CardError } from './CardError.js';
import type { DerivedFrom } from './DerivedFrom.js';
import type { Diff } from './Diff.js';
import type { DiffOptions } from './DiffOptions.js';
import { ENVELOPE } from './Envelope.js';
import { FieldCard } from './FieldCard.js';
import type { FieldDescriptor } from './FieldDescriptor.js';
import { SchemaComparison } from './SchemaComparison.js';
import type { SchemaDescriptor } from './SchemaDescriptor.js';

type FieldsOf<T> = { [K in keyof T]-?: Field<T[K]> };

/**
 * An entity written as JSON, for another process to read.
 * Ex: `Card.fromSchema(Post).descriptor`.
 *
 * Documented: [the identity card](https://fougere.dev/docs/extending/card-and-wire).
 */
export class Card<T = Values<Fields>> {
  private constructor(readonly descriptor: SchemaDescriptor) {}

  static fromSchema<TFields extends Fields>(
    schema: SchemaView<TFields>,
    name?: string,
  ): Card<Values<TFields>> {
    const fields = Object.entries(schema.getFields());
    const cards = new Map(
      fields.map(([key, field]) => [key, FieldCard.fromField(key, field)]),
    );
    const groups = { unique: schema.getUnique(), index: schema.getIndex() };
    for (const kind of SchemaConstraints.kinds) {
      for (const group of groups[kind])
        for (const member of group) cards.get(member)?.addGroup(kind, group);
    }

    const validator = new InputValidator(schema.getFields());
    const required = schema.getOpts().patch
      ? []
      : fields.filter(([, field]) => validator.requires(field)).map(([key]) => key);
    const title = name ?? Card.titleOf(schema);
    const origin = Card.originOf(schema);

    return new Card<Values<TFields>>({
      type: 'object',
      properties: Object.fromEntries(
        [...cards].map(([key, card]) => [key, card.descriptor]),
      ),
      ...ENVELOPE,
      ...(title && { title }),
      ...(required.length > 0 && { required }),
      ...(origin && { 'x-fougere-derived': origin }),
    });
  }

  static fromDescriptor<T = Values<Fields>>(descriptor: SchemaDescriptor): Card<T> {
    return new Card<T>(descriptor);
  }

  static titleOf(schema: SchemaView): string {
    return schema.derivation?.sourceName ?? schema.name;
  }

  get origin(): DerivedFrom | undefined {
    return this.descriptor['x-fougere-derived'];
  }

  toSchema(resolve?: Resolver, name?: string): SchemaConstructor<FieldsOf<T>> {
    const cards = Object.entries(this.properties(name)).map(
      ([key, property]) => [key, new FieldCard(key, property)] as const,
    );
    const groupsOf = (kind: 'unique' | 'index') =>
      cards.flatMap(([, card]) => card.groupsOf(kind));
    const schema = Schema.fromFields({
      fields: Object.fromEntries(
        cards.map(([key, card]) => [key, card.toField(resolve)]),
      ),
      constraints: new SchemaConstraints({
        unique: groupsOf('unique'),
        index: groupsOf('index'),
      }),
    });
    const title = name ?? this.descriptor.title;
    if (title)
      Object.defineProperty(schema, 'name', { value: title, configurable: true });

    return schema as unknown as SchemaConstructor<FieldsOf<T>>;
  }

  diff(other: Card, options: DiffOptions = {}): Diff {
    return new SchemaComparison(this.descriptor, other.descriptor, options).diff();
  }

  private properties(name: string | undefined): Record<string, FieldDescriptor> {
    const { descriptor } = this;
    const subject = name ? `schema '${name}'` : 'this schema';
    if (!isObject(descriptor))
      throw new CardError(
        `${subject} is not an object`,
        'A card carries one JSON Schema per facade.',
      );
    const { 'x-fougere-version': version, properties } = descriptor;
    if (version !== ENVELOPE['x-fougere-version']) {
      throw new CardError(
        `${subject} states \`x-fougere-version: ${JSON.stringify(version)}\` and this reader speaks 1`,
        'A producer and its readers move together: re-sync the consumer, or serve the version it speaks.',
      );
    }
    if (!isObject(properties)) {
      throw new CardError(
        `${subject} carries no \`properties\` object`,
        'A schema is its fields; there is nothing to rebuild.',
      );
    }
    for (const [key, property] of Object.entries(properties)) {
      if (isObject(property)) continue;
      throw new CardError(
        `${subject} states \`${key}\` as ${JSON.stringify(property)}`,
        'A field is one JSON Schema object, and there is nothing to rebuild from that.',
      );
    }

    return properties;
  }

  private static originOf({ derivation }: SchemaView): DerivedFrom | undefined {
    return (
      derivation && {
        from: derivation.sourceName,
        nameOf: Object.fromEntries(
          Object.entries(derivation.nameOf).map(([key, name]) => [key, name ?? null]),
        ),
      }
    );
  }
}
