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

  private constructor(private readonly field: Field, private readonly options: ValidateOptions) {}

  static of(field: Field, options: ValidateOptions = { byServer: true }): FieldValueValidator {
    return new FieldValueValidator(field, options);
  }

  parse(value: unknown): Verdict {
    const verdict = this.validate(value);

    if ('message' in verdict || value === null) return verdict;

    return this.options.byServer ? Boundary.readDates(this.field.shape, value) : Boundary.of(this.field).decode(value);
  }

  validate(value: unknown): Verdict {
    const refusal = this.refusalOfShape(value);

    return this.refusalInside(value, this.options.isRefused || refusal !== undefined) ?? refusal ?? this.refusalOfFormat(value) ?? { value };
  }

  /** What JSON Schema says of the whole value, once: a part of it is judged with it. */
  private refusalOfShape(value: unknown): Verdict | undefined {
    const { shape } = this.field;
    if (Number.isNaN(value)) return { message: 'Expected a number' };
    if (value instanceof Date && Shapes.typeOf(shape) === 'date') return Number.isNaN(value.getTime()) ? { message: 'Invalid date' } : undefined;
    if (this.options.isPart) return undefined;
    const judged = this.options.patch ? FieldValueValidator.withoutRequired(shape) : shape;
    const refusal = JsonSchemaValidator.of(judged as JsonSchema).refusalOf(FieldValueValidator.withoutDates(shape, value), []);

    return refusal && (refusal.path.length > 0 ? refusal : { message: refusal.message });
  }

  /** What an object or a list holds, judged as the row of an entity: who may write it, and its formats. */
  private refusalInside(value: unknown, isRefused: boolean): Verdict | undefined {
    const embedded = EmbeddedFields.of(this.field.shape);
    if (!embedded?.holds(value)) return undefined;
    const row = embedded.toRow(value);
    const fields = embedded.fieldsOf(row);
    const judged = isRefused && embedded.isClosed ? row : Object.fromEntries(Object.entries(row).filter(([key]) => Object.hasOwn(fields, key)));
    const result = InputValidator.of(fields, { ...this.options, isPart: true, isRefused }).validate(judged);

    return result.success ? embedded.givenTwice(row) : result.errors[0];
  }

  private refusalOfFormat(value: unknown): Verdict | undefined {
    if (typeof value !== 'string') return undefined;
    const base = Shapes.of(this.field.shape).base;
    const name = base?.type === 'string' ? base.format : undefined;
    if (name === undefined) return undefined;
    const accepts = this.options.isPart ? StringFormats.find(name) : FieldValueValidator.customFormatOf(name);

    return accepts && !accepts(value) ? { message: `String does not match format "${name}".` } : undefined;
  }

  /** In a change, an entity that is there may be sent in part: `refusalInside` says which of its fields are missing. */
  private static withoutRequired(shape: Shape): Shape {
    const known = this.partial.get(shape);
    if (known) return known;
    const inside = (one: unknown): unknown => (isObject(one) ? FieldValueValidator.withoutRequired(one as unknown as Shape) : one);
    const partial = {
      ...shape,
      ...(shape.required && { required: shape.required.filter((name) => !Object.hasOwn(shape.properties ?? {}, name)) }),
      ...(shape.properties && { properties: Object.fromEntries(Object.entries(shape.properties).map(([name, one]) => [name, inside(one)])) }),
      ...(shape.items && { items: inside(shape.items) }),
      ...(shape.prefixItems && { prefixItems: shape.prefixItems.map(inside) }),
      ...(isObject(shape.additionalProperties) && { additionalProperties: inside(shape.additionalProperties) }),
    } as Shape;
    this.partial.set(shape, partial);

    return partial;
  }

  /** The value with its dates as text, the only form JSON Schema judges. */
  private static withoutDates(shape: Shape | undefined, value: unknown): unknown {
    if (Shapes.typeOf(shape) === 'date') return value instanceof Date && !Number.isNaN(value.getTime()) ? value.toISOString() : value;
    const embedded = EmbeddedFields.of(shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);
    const fields = embedded.fieldsOf(row);

    return embedded.toValue(Object.fromEntries(Object.entries(row).map(([key, member]) => [key, FieldValueValidator.withoutDates(fields[key]?.shape, member)])));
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
