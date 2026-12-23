import { Axes } from '../../axis/Axes.js';
import type { Resolver } from '../../axis/Resolver.js';
import { Shapes } from '../../axis/shape/Shape.js';
import { Field, type FieldDeclaration } from '../../field/Field.js';
import type { JsonSchema } from '../../lib/JsonSchema.js';
import { isObject } from '../../lib/utils.js';
import { dotted } from '../../lib/ValidationResult.js';
import type { ConstraintKind } from '../../SchemaConstraints.js';
import { SchemaError } from '../../SchemaError.js';
import { JsonSchemaValidator } from '../../validator/JsonSchemaValidator.js';
import type { CardForm } from './CardForm.js';
import { CardForms } from './CardForms.js';
import { CardError } from './CardError.js';
import type { FieldDescriptor } from './FieldDescriptor.js';
import type { FieldExtension } from './FieldExtension.js';

/** One field as a card writes it: its shape as JSON Schema, and each axis under `x-fougere`. */
export class FieldCard {
  constructor(private readonly name: string, readonly descriptor: FieldDescriptor) {}

  static of(name: string, field: Field): FieldCard {
    const extension: Record<string, unknown> = {};
    for (const [axis, value] of Object.entries(field.axes)) {
      const form = CardForms.find(axis);
      const cardValue = form ? form.describe(value, name) : value;
      if (cardValue !== undefined) extension[axis] = cardValue;
    }

    return new FieldCard(name, {
      ...FieldCard.withoutUndefined(field.shape) as FieldDescriptor,
      ...(Object.keys(extension).length > 0 && { 'x-fougere': extension as FieldExtension }),
    });
  }

  /** Adds a group the field belongs to, since a reader sees one field at a time. */
  addGroup(kind: ConstraintKind, group: readonly string[]): void {
    const extension = (this.descriptor['x-fougere'] ??= {}) as { role?: Partial<Record<ConstraintKind, string[][]>> };
    const role = extension.role ??= {};
    (role[kind] ??= []).push([...group]);
  }

  /** The groups of several fields it belongs to. */
  groupsOf(kind: ConstraintKind): string[][] {
    return (this.descriptor['x-fougere']?.role?.[kind] ?? []).filter((group) => group.length > 1).map((group) => [...group]);
  }

  /** The field again, as the process that wrote the card declares it. */
  toField(resolve?: Resolver): Field {
    const shape = this.shape();
    this.refuseInvalidPatterns(shape);

    return new Field({ shape, ...this.axes(resolve) } as FieldDeclaration, this.name);
  }

  private shape(): Field['shape'] {
    const shape = FieldCard.shapeIn(this.descriptor);
    if (!shape) throw new SchemaError(`Field '${this.name}' has no type in the description received from the other process.`);

    return shape;
  }

  private axes(resolve?: Resolver): Record<string, unknown> {
    const extension: Record<string, unknown> = this.descriptor['x-fougere'] ?? {};
    const axes: Record<string, unknown> = {};
    for (const axis of Axes.names.filter((name) => extension[name] !== undefined)) {
      const form = CardForms.find(axis);
      if (form) this.refuseInvalidAxis(form, axis, extension[axis]);
      axes[axis] = form ? form.reconstruct(extension[axis], resolve) : extension[axis];
    }

    return axes;
  }

  /** What a card wrote for an axis, judged by the format of who writes it. */
  private refuseInvalidAxis({ format }: CardForm, axis: string, value: unknown): void {
    const refusal = JsonSchemaValidator.of(format.schema as JsonSchema).refusalOf(value, [axis]);
    if (refusal) throw new SchemaError(`Field '${this.name}': ${dotted(refusal.path)}: ${refusal.message}`);
  }

  /** A `pattern` that does not compile, refused before any row arrives. */
  private refuseInvalidPatterns(shape: Field['shape']): void {
    for (const pattern of Shapes.patterns(shape)) {
      try {
        new RegExp(pattern, 'u');
      } catch (error) {
        throw new CardError(
          `Field '${this.name}' states \`pattern: ${JSON.stringify(pattern)}\`, which is not a regular expression`,
          (error as Error).message,
        );
      }
    }
  }

  /** The shape of a property, `undefined` when it states no type but `null`. */
  private static shapeIn({ 'x-fougere': _extension, ...property }: FieldDescriptor): Field['shape'] | undefined {
    if (!Shapes.typesOf(property).some((type) => type !== 'null')) return undefined;
    const { items } = property;

    return FieldCard.withoutUndefined({ ...property, ...(isObject(items) && { items: FieldCard.shapeIn(items) }) }) as Field['shape'];
  }

  private static withoutUndefined(shape: object): object {
    return Object.fromEntries(Object.entries(shape).filter(([, value]) => value !== undefined));
  }
}
