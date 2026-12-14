import { Axes } from '../axis/Axes.js';
import { Boundary } from '../axis/boundary/Boundary.js';
import { Lifecycle } from '../axis/lifecycle/Lifecycle.js';
import { Shapes, type Shape } from '../axis/shape/Shape.js';
import { isObject } from '../lib/utils.js';
import { Role } from '../axis/role/Role.js';
import type { Field } from '../field/Field.js';
import type { Fields } from '../field/Fields.js';
import type { Verdict } from '../lib/Verdict.js';
import type { ValidationError } from '../lib/ValidationError.js';
import type { ValidationResult } from '../lib/ValidationResult.js';
import { FieldValueValidator } from './FieldValueValidator.js';
import { InputRefusal } from './InputRefusal.js';
import type { ValidateOptions } from './ValidateOptions.js';

export class InputValidator {
  private constructor(
    private readonly fields: Fields,
    private readonly options: ValidateOptions,
  ) {}

  static of(fields: Fields, options: ValidateOptions = {}): InputValidator {
    return new InputValidator(fields, options);
  }

  /** Whether an input must carry this field; the registered axes decide. */
  requires(field: Field): boolean {
    return !Axes.all.some((axis) => !(this.options.byServer && axis === Boundary) && axis.admitsAbsence?.(field));
  }

  /** Hands on the value it PARSED, so a handler never re-checks a row. */
  validate(input: unknown): ValidationResult<Record<string, unknown>> {
    if (typeof input !== 'object' || input === null) {
      return {
        success: false,
        errors: [{ path: [], message: InputRefusal.notAnObject }],
      };
    }

    const data = input as Record<string, unknown>;
    const errors: ValidationError[] = this.unknownIn(data);
    const row: Record<string, unknown> = {};

    for (const [key, field] of Object.entries(this.fields)) {
      const verdict = this.admit(field, data[key]);
      if (verdict === undefined) continue;
      if ('message' in verdict)
        errors.push({ path: [key, ...(verdict.path ?? [])], message: verdict.message });
      else row[key] = verdict.value;
    }

    if (errors.length > 0) return { success: false, errors };

    return { success: true, data: row };
  }

  private unknownIn(data: Record<string, unknown>): ValidationError[] {
    return Object.keys(data)
      .filter((key) => !Object.hasOwn(this.fields, key))
      .map((key) => ({ path: [key], message: InputRefusal.unknownField }));
  }

  private admit(field: Field, value: unknown): Verdict | undefined {
    if (value === undefined) return this.whenAbsent(field);

    if (!this.options.byServer && Boundary.of(field).readOnly()) return { message: InputRefusal.readOnly };
    const nested = this.options.byServer ? undefined : readOnlyIn(field.shape, value);
    if (nested) return { message: InputRefusal.readOnly, path: nested };
    if (Role.of(field).isCollection()) return { message: InputRefusal.readOnly };
    if (this.options.patch && !this.options.byServer && Lifecycle.of(field).immutable())
      return { message: InputRefusal.immutable };

    return FieldValueValidator.of(field).parse(value);
  }

  private whenAbsent(field: Field): Verdict | undefined {
    if (this.options.patch) return undefined;

    return this.requires(field) ? { message: InputRefusal.required } : undefined;
  }
}

/** Where a value states what an entity inside it keeps for the server, `['line', 'price']` of `json(Line)`. */
function readOnlyIn(shape: Shape | undefined, value: unknown): string[] | undefined {
  const base = Shapes.of(shape).base;
  if (base?.type === 'array' && Array.isArray(value)) return firstIn(value.entries(), () => base.items as Shape | undefined);
  if (base?.type !== 'object' || !base.properties || !isObject(value)) return undefined;
  const properties = base.properties as Record<string, Shape & { readOnly?: boolean }>;
  const stated = Object.entries(value).filter(([key, held]) => held !== undefined && Object.hasOwn(properties, key));

  return stated.filter(([key]) => properties[key]!.readOnly).map(([key]) => [key])[0] ?? firstIn(stated, (key) => properties[key]);
}

function firstIn<Key extends string | number>(held: Iterable<readonly [Key, unknown]>, shapeOf: (key: Key) => Shape | undefined): string[] | undefined {
  for (const [key, value] of held) {
    const nested = readOnlyIn(shapeOf(key), value);
    if (nested) return [String(key), ...nested];
  }

  return undefined;
}
