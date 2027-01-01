import { Axes } from '../../axis/Axes.js';
import type { Resolver } from '../../axis/Resolver.js';
import { Shapes } from '../../axis/shape/Shape.js';
import { Field } from '../../field/Field.js';
import type { JsonSchema } from '../../lib/JsonSchema.js';
import { FougereError } from '@fougere/error';
import { isObject } from '../../lib/utils.js';
import { dotted } from '../../lib/ValidationResult.js';
import type { ConstraintKind } from '../../SchemaConstraints.js';
import { SchemaError } from '../../SchemaError.js';
import { JsonSchemaValidator } from '../../validator/JsonSchemaValidator.js';
import type { CardForm } from './CardForm.js';
import { CardForms } from './CardForms.js';
import { CardError } from './CardError.js';
import type { FieldDescriptor } from './FieldDescriptor.js';

export class FieldCard {
  constructor(
    private readonly name: string,
    readonly descriptor: FieldDescriptor,
  ) {}

  static fromField(name: string, field: Field): FieldCard {
    const extension: Record<string, unknown> = {};
    for (const [axis, value] of Object.entries(field.axes)) {
      const form = CardForms.find(axis);
      const cardValue = form ? form.describe(value, name) : value;
      if (cardValue !== undefined) extension[axis] = cardValue;
    }

    return new FieldCard(name, {
      ...FieldCard.withoutUndefined(field.shape),
      ...(Object.keys(extension).length > 0 && { 'x-fougere': extension }),
    });
  }

  addGroup(kind: ConstraintKind, group: readonly string[]): void {
    const extension = (this.descriptor['x-fougere'] ??= {}) as {
      role?: Partial<Record<ConstraintKind, string[][]>>;
    };
    const role = (extension.role ??= {});
    (role[kind] ??= []).push([...group]);
  }

  groupsOf(kind: ConstraintKind): string[][] {
    return (this.descriptor['x-fougere']?.role?.[kind] ?? [])
      .filter((group) => group.length > 1)
      .map((group) => [...group]);
  }

  toField(resolve?: Resolver): Field {
    const shape = this.shape();
    this.refuseInvalidPatterns(shape);

    return new Field({ shape, ...this.axes(resolve) }, this.name);
  }

  private shape(): Field['shape'] {
    const shape = FieldCard.shapeIn(this.descriptor);
    if (!shape)
      throw new SchemaError(
        `Field '${this.name}' has no type in the description received from the other process.`,
      );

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

  private refuseInvalidAxis({ format }: CardForm, axis: string, value: unknown): void {
    const refusal = JsonSchemaValidator.for(format.schema as JsonSchema).refusalOf(
      value,
      [axis],
    );
    if (refusal)
      throw new SchemaError(
        `Field '${this.name}': ${dotted(refusal.path)}: ${refusal.message}`,
      );
  }

  private refuseInvalidPatterns(shape: Field['shape']): void {
    for (const pattern of Shapes.patterns(shape)) {
      try {
        new RegExp(pattern, 'u');
      } catch (error) {
        throw new CardError(
          `Field '${this.name}' states \`pattern: ${JSON.stringify(pattern)}\`, which is not a regular expression`,
          FougereError.from(error).message,
        );
      }
    }
  }

  private static shapeIn({
    'x-fougere': _extension,
    ...property
  }: FieldDescriptor): Field['shape'] | undefined {
    if (!Shapes.typesOf(property).some((type) => type !== 'null')) return undefined;
    const { items } = property;

    return FieldCard.withoutUndefined({
      ...property,
      ...(isObject(items) && { items: FieldCard.shapeIn(items) }),
    }) as Field['shape'];
  }

  private static withoutUndefined(shape: object): object {
    return Object.fromEntries(
      Object.entries(shape).filter(([, value]) => value !== undefined),
    );
  }
}
