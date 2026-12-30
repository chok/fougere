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

export class FieldValueValidator {
  private static readonly plans = new WeakMap<object, ShapePlan>();

  private constructor(private readonly field: Field, private readonly options: ValidateOptions) {}

  static of(field: Field, options: ValidateOptions = { byServer: true }): FieldValueValidator {
    return new FieldValueValidator(field, options);
  }

  /** The value admitted, then decoded into its domain form. */
  parse(value: unknown): Verdict {
    const verdict = this.validate(value);

    return 'message' in verdict || value === null ? verdict : Boundary.of(this.field).decode(value);
  }

  validate(value: unknown): Verdict {
    const { shape } = this.field;
    const embedded = EmbeddedFields.of(shape);
    if (embedded?.isClosed && isObject(value)) return this.verdictOn(value, embedded.fields);

    const item = EmbeddedFields.itemOf(shape);
    if (item && Array.isArray(value)) {
      const items = Object.fromEntries(value.map((_, index) => [index, item]));
      const alone = EmbeddedFields.listAlone(shape);

      return this.validateAlone(value, alone) ?? this.verdictOn(Object.fromEntries(value.entries()), items, value);
    }

    return this.validateAlone(value, shape) ?? { value };
  }

  /** An object is judged as an entity with these fields. */
  private verdictOn(row: Record<string, unknown>, fields: Fields, value: unknown = row): Verdict {
    const result = InputValidator.of(fields, this.options).validate(row);

    return result.success ? { value } : result.errors[0]!;
  }

  /** What refuses the value whatever it holds. */
  private validateAlone(value: unknown, shape: Shape): Verdict | undefined {
    const type = Shapes.typeOf(shape);
    if (type === 'date' && value instanceof Date) return Number.isNaN(value.getTime()) ? { message: 'Invalid date' } : undefined;
    if (Number.isNaN(value)) return { message: 'Expected a number' };

    const isNested = type === 'object' || type === 'array';
    const refusal = JsonSchemaValidator.of(shape as JsonSchema).refusalOf(isNested ? Boundary.of({ shape } as Field).encode(value) : value, []);
    if (refusal) return refusal.path.length > 0 ? refusal : { message: refusal.message };

    const { custom, formatName } = FieldValueValidator.planFor(shape);

    return custom && typeof value === 'string' && !custom(value) ? { message: `String does not match format "${formatName}".` } : undefined;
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

  /** Whether this process judges the format — natively, or by what `StringFormats` holds. */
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
