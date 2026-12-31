import { format as engineFormats } from '@cfworker/json-schema';
import { Boundary } from '../axis/boundary/Boundary.js';
import type { FormatPredicate } from '../axis/shape/FormatPredicate.js';
import { StringFormats } from '../axis/shape/StringFormats.js';
import type { Shape } from '../axis/shape/Shape.js';
import { Shapes } from '../axis/shape/Shape.js';
import { EmbeddedFields } from '../field/EmbeddedFields.js';
import type { Field } from '../field/Field.js';
import type { Fields } from '../field/Fields.js';
import { isObject } from '../lib/utils.js';
import type { Verdict } from '../lib/Verdict.js';
import { SchemaError } from '../SchemaError.js';
import type { JsonSchema } from '../lib/JsonSchema.js';
import type { ValidateOptions } from './ValidateOptions.js';
import { InputValidator } from './InputValidator.js';
import { JsonSchemaValidator } from './JsonSchemaValidator.js';

interface ShapePlan {
  custom?: FormatPredicate;
  formatName?: string;
}

/** Checks the value of one field. */
export class FieldValueValidator {
  private static readonly plans = new WeakMap<object, ShapePlan>();
  private static readonly withoutContent = new WeakMap<object, Shape>();

  private constructor(private readonly field: Field, private readonly options: ValidateOptions) {}

  static of(field: Field, options: ValidateOptions = { byServer: true }): FieldValueValidator {
    return new FieldValueValidator(field, options);
  }

  parse(value: unknown): Verdict {
    const verdict = this.validate(value);

    return 'message' in verdict || value === null ? verdict : Boundary.of(this.field).decode(value);
  }

  validate(value: unknown): Verdict {
    return this.refusalInside(value) ?? this.refusalOfShape(value) ?? { value };
  }

  /** An object is judged as a row of an entity is, a list item by item. */
  private refusalInside(value: unknown): Verdict | undefined {
    const { shape } = this.field;
    const embedded = EmbeddedFields.of(shape);
    if (embedded && isObject(value)) {
      const named = Object.entries(value).filter(([key]) => embedded.isClosed || Object.hasOwn(embedded.fields, key));

      return this.refusalOfRow(Object.fromEntries(named), embedded.fields);
    }

    const item = EmbeddedFields.itemOf(shape);
    if (!item || shape.prefixItems || !Array.isArray(value)) return undefined;
    const items = Object.fromEntries(value.entries());

    return this.refusalOfRow(items, Object.fromEntries(Object.keys(items).map((index) => [index, item])));
  }

  private refusalOfRow(row: Record<string, unknown>, fields: Fields): Verdict | undefined {
    const result = InputValidator.of(fields, this.options).validate(row);

    return result.success ? undefined : result.errors[0];
  }

  /** What the shape says of the value itself, what it holds being judged already. */
  private refusalOfShape(value: unknown): Verdict | undefined {
    const { shape } = this.field;
    const type = Shapes.typeOf(shape);
    if (type === 'date' && value instanceof Date) return Number.isNaN(value.getTime()) ? { message: 'Invalid date' } : undefined;
    if (Number.isNaN(value)) return { message: 'Expected a number' };

    const isNested = type === 'object' || type === 'array';
    const refusal = JsonSchemaValidator.of(FieldValueValidator.alone(shape) as JsonSchema).refusalOf(isNested ? FieldValueValidator.withoutDates(shape, value) : value, []);
    if (refusal) return refusal.path.length > 0 ? refusal : { message: refusal.message };

    const { custom, formatName } = FieldValueValidator.planFor(shape);

    return custom && typeof value === 'string' && !custom(value) ? { message: `String does not match format "${formatName}".` } : undefined;
  }

  /** The shape of an object without that of its fields, of a list without that of its items. */
  private static alone(shape: Shape): Shape {
    const embedded = EmbeddedFields.of(shape);
    if (!embedded && (!EmbeddedFields.itemOf(shape) || shape.prefixItems)) return shape;
    const alone = this.withoutContent.get(shape) ?? {
      ...shape,
      ...(embedded ? { properties: Object.fromEntries(Object.keys(embedded.fields).map((name) => [name, true])) } : { items: undefined }),
    };
    this.withoutContent.set(shape, alone);

    return alone;
  }

  /** The value with its dates as text, the only form JSON Schema judges. */
  private static withoutDates(shape: Shape | undefined, value: unknown): unknown {
    if (Shapes.typeOf(shape) === 'date') return value instanceof Date ? value.toISOString() : value;
    const embedded = EmbeddedFields.of(shape);
    if (embedded && isObject(value))
      return Object.fromEntries(Object.entries(value).map(([key, member]) => [key, FieldValueValidator.withoutDates(embedded.fields[key]?.shape, member)]));
    const item = EmbeddedFields.itemOf(shape);

    return item && Array.isArray(value) ? value.map((one) => FieldValueValidator.withoutDates(item.shape, one)) : value;
  }

  private static planFor(shape: Shape): ShapePlan {
    let plan = this.plans.get(shape);
    if (!plan) {
      const base = Shapes.of(shape).base;
      const formatName = base?.type === 'string' ? base.format : undefined;
      plan = {
        custom: formatName === undefined ? undefined : this.customFormatOf(formatName),
        formatName,
      };
      this.plans.set(shape, plan);
    }

    return plan;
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
