import { format as engineFormats } from '@cfworker/json-schema';
import { Boundary } from '../axis/boundary/Boundary.js';
import type { FormatPredicate } from '../axis/shape/FormatPredicate.js';
import { StringFormats } from '../axis/shape/StringFormats.js';
import type { Shape } from '../axis/shape/Shape.js';
import { Shapes } from '../axis/shape/Shape.js';
import { EmbeddedFields } from '../field/EmbeddedFields.js';
import type { Field } from '../field/Field.js';
import { isObject } from '../lib/utils.js';
import type { Verdict } from '../lib/Verdict.js';
import { SchemaError } from '../SchemaError.js';
import type { JsonSchema } from '../lib/JsonSchema.js';
import type { ValidateOptions } from './ValidateOptions.js';
import { InputValidator } from './InputValidator.js';
import { JsonSchemaValidator } from './JsonSchemaValidator.js';

/** Checks the value of one field. */
export class FieldValueValidator {
  private static readonly partial = new WeakMap<object, Shape>();

  constructor(
    private readonly field: Field,
    private readonly options: ValidateOptions = { byServer: true },
  ) {}

  parse(value: unknown): Verdict {
    const verdict = this.validate(value);

    if ('message' in verdict || value === null) return verdict;

    return this.options.byServer
      ? Boundary.readDates(this.field.shape, value)
      : new Boundary(this.field).decode(value);
  }

  validate(value: unknown): Verdict {
    const refusal = this.refusalOfShape(value);

    return (
      this.refusalInside(value, this.options.isRefused || refusal !== undefined) ??
      refusal ??
      this.refusalOfFormat(value) ?? { value }
    );
  }

  private refusalOfShape(value: unknown): Verdict | undefined {
    const { shape } = this.field;
    if (Number.isNaN(value)) return { message: 'Expected a number' };
    if (value instanceof Date && Shapes.typeOf(shape) === 'date')
      return Number.isNaN(value.getTime()) ? { message: 'Invalid date' } : undefined;
    if (this.options.isPart) return undefined;
    const refusal = JsonSchemaValidator.for(
      FieldValueValidator.withoutRequired(shape) as JsonSchema,
    ).refusalOf(FieldValueValidator.withoutDates(shape, value), []);

    return refusal && (refusal.path.length > 0 ? refusal : { message: refusal.message });
  }

  private refusalInside(value: unknown, isRefused: boolean): Verdict | undefined {
    const embedded = EmbeddedFields.in(this.field.shape);
    if (!embedded?.holds(value)) return undefined;
    const row = embedded.toRow(value);
    const fields = embedded.fieldsOf(row);
    const judged =
      isRefused && embedded.isClosed
        ? row
        : Object.fromEntries(
            Object.entries(row).filter(([key]) => Object.hasOwn(fields, key)),
          );
    const result = new InputValidator(fields, {
      ...this.options,
      isPart: true,
      isRefused,
    }).validate(judged);

    return result.success ? embedded.givenTwice(row) : result.errors[0];
  }

  private refusalOfFormat(value: unknown): Verdict | undefined {
    if (typeof value !== 'string') return undefined;
    const base = Shapes.withoutNull(this.field.shape);
    const name = base?.type === 'string' ? base.format : undefined;
    if (name === undefined) return undefined;
    const accepts = this.options.isPart
      ? StringFormats.find(name)
      : FieldValueValidator.customFormatOf(name);

    return accepts && !accepts(value)
      ? { message: `String does not match format "${name}".` }
      : undefined;
  }

  private static withoutRequired(shape: Shape): Shape {
    const known = this.partial.get(shape);
    if (known) return known;
    const inside = (one: unknown): unknown =>
      isObject(one) ? FieldValueValidator.withoutRequired(one as unknown as Shape) : one;
    const partial = {
      ...shape,
      ...(shape.required && {
        required: shape.required.filter(
          (name) => !Object.hasOwn(shape.properties ?? {}, name),
        ),
      }),
      ...(shape.properties && {
        properties: Object.fromEntries(
          Object.entries(shape.properties).map(([name, one]) => [name, inside(one)]),
        ),
      }),
      ...(shape.items && { items: inside(shape.items) }),
      ...(shape.prefixItems && { prefixItems: shape.prefixItems.map(inside) }),
      ...(isObject(shape.additionalProperties) && {
        additionalProperties: inside(shape.additionalProperties),
      }),
    } as Shape;
    this.partial.set(shape, partial);

    return partial;
  }

  private static withoutDates(shape: Shape | undefined, value: unknown): unknown {
    if (Shapes.typeOf(shape) === 'date')
      return value instanceof Date && !Number.isNaN(value.getTime())
        ? value.toISOString()
        : value;
    const embedded = EmbeddedFields.in(shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);
    const fields = embedded.fieldsOf(row);

    return embedded.toValue(
      Object.fromEntries(
        Object.entries(row).map(([key, member]) => [
          key,
          FieldValueValidator.withoutDates(fields[key]?.shape, member),
        ]),
      ),
    );
  }

  static answers(name: string): boolean {
    return name in engineFormats || StringFormats.find(name) !== undefined;
  }

  private static customFormatOf(name: string): FormatPredicate | undefined {
    const custom = StringFormats.find(name);
    if (!custom && !(name in engineFormats)) {
      throw new SchemaError(
        `Unknown format '${name}'. Define it in vocabulary/: export const ${name} = StringFormats.term('${name}', …).`,
      );
    }

    return custom;
  }
}
