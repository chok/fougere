import { Validator } from '@cfworker/json-schema';
import type { JsonSchema } from '../lib/JsonSchema.js';
import type { ValidationError } from '../lib/ValidationError.js';
import { EngineRefusal } from './EngineRefusal.js';
import { JsonValue } from './JsonValue.js';

/** The one door onto the JSON Schema engine. */
export class JsonSchemaValidator {
  private static readonly bySchema = new WeakMap<JsonSchema, JsonSchemaValidator>();

  /** Stops at the first refusal, where the other one reads the value to its end. */
  private firstEngine?: Validator;

  private fullEngine?: Validator;

  private constructor(private readonly schema: JsonSchema) {}

  static of(schema: JsonSchema): JsonSchemaValidator {
    const validator = this.bySchema.get(schema) ?? new JsonSchemaValidator(schema);
    this.bySchema.set(schema, validator);

    return validator;
  }

  /** `refusalOf({ update: 'maybe' }, ['lifecycle'])` → `lifecycle.update: Unknown value. It takes "now", "forbidden".` */
  refusalOf(value: unknown, path: readonly string[]): ValidationError | undefined {
    this.firstEngine ??= new Validator(this.schema, '2020-12', true);
    const refusals = this.judge(this.firstEngine, value, path);
    if (!Array.isArray(refusals)) return refusals;
    if (refusals.length === 0) return undefined;
    const reasons = refusals.filter((refusal) => refusal.isReason);

    return (reasons.length > 0 ? EngineRefusal.deepest(reasons) : refusals[0]!).under(path);
  }

  /** Every refusal, one per key. */
  refusalsOf(value: unknown, path: readonly string[]): ValidationError[] {
    this.fullEngine ??= new Validator(this.schema, '2020-12', false);
    const refusals = this.judge(this.fullEngine, value, path);
    if (!Array.isArray(refusals)) return [refusals];
    if (refusals.length === 0) return [];
    const byKey = Map.groupBy(refusals.filter((refusal) => refusal.isReason), (refusal) => refusal.key);
    if (byKey.size > 1) byKey.delete('');

    return byKey.size > 0
      ? [...byKey.values()].map((reasons) => EngineRefusal.deepest(reasons).under(path))
      : [refusals[0]!.under(path)];
  }

  /** What the engine refuses, or the one refusal of a value it cannot read. */
  private judge(engine: Validator, value: unknown, path: readonly string[]): EngineRefusal[] | ValidationError {
    const json = new JsonValue(value);
    try {
      const { valid, errors } = engine.validate(json.value);

      return valid ? [] : errors.map((unit) => new EngineRefusal(unit));
    } catch {
      const behaviour = json.behaviour();

      return { path: [...path, ...behaviour.path], message: `Expected a JSON value — got ${typeof behaviour.value}` };
    }
  }
}
