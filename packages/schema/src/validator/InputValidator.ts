import { Axes } from '../axis/Axes.js';
import { Boundary } from '../axis/boundary/Boundary.js';
import { Lifecycle } from '../axis/lifecycle/Lifecycle.js';
import { NestedValue } from '../axis/shape/NestedValue.js';
import type { Shape } from '../axis/shape/Shape.js';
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
    if (!this.options.byServer && Boundary.of(field).in === 'closed') return false;

    return !Axes.admitsAbsence(field);
  }

  /** Hands on the value it PARSED, so a handler never re-checks a row. */
  validate(input: unknown): ValidationResult<Record<string, unknown>> {
    if (!isObject(input)) {
      return {
        success: false,
        errors: [{ path: [], message: InputRefusal.notAnObject }],
      };
    }

    const errors: ValidationError[] = this.unknownIn(input);
    const row: Record<string, unknown> = {};

    for (const [key, field] of Object.entries(this.fields)) {
      const verdict = this.admit(field, input[key]);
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

    if (!this.options.byServer && Boundary.of(field).in === 'closed') return { message: InputRefusal.readOnly };
    const path = this.options.byServer ? undefined : this.readOnlyPath(field.shape, value);
    if (path) return { message: InputRefusal.readOnly, path };
    if (Role.of(field).relation?.kind === 'many') return { message: InputRefusal.readOnly };
    if (this.options.patch && !this.options.byServer && Lifecycle.of(field).update === 'forbidden')
      return { message: InputRefusal.immutable };

    return FieldValueValidator.of(field).parse(value);
  }

  private whenAbsent(field: Field): Verdict | undefined {
    if (this.options.patch) return undefined;

    return this.requires(field) ? { message: InputRefusal.required } : undefined;
  }

  /** Where a value states what an entity inside it keeps for the server, `['line', 'price']` of `json(Line)`. */
  private readOnlyPath(shape: Shape | undefined, value: unknown): string[] | undefined {
    const members = new NestedValue(shape, value).members();
    const readOnly = members.find((member) => member.shape.readOnly);
    if (readOnly) return [readOnly.key];

    for (const member of members) {
      const path = this.readOnlyPath(member.shape, member.value);
      if (path) return [member.key, ...path];
    }

    return undefined;
  }
}
