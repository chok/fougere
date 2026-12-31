import { Axes } from '../axis/Axes.js';
import { Boundary } from '../axis/boundary/Boundary.js';
import { Lifecycle } from '../axis/lifecycle/Lifecycle.js';
import { isObject } from '../lib/utils.js';
import { Role } from '../axis/role/Role.js';
import type { Field } from '../field/Field.js';
import type { Fields } from '../field/Fields.js';
import type { Verdict } from '../lib/Verdict.js';
import type { ValidationError } from '../lib/ValidationError.js';
import type { ValidationResult } from '../lib/ValidationResult.js';
import { FieldValueValidator } from './FieldValueValidator.js';
import { InputRefusal } from '../lib/InputRefusal.js';
import type { ValidateOptions } from './ValidateOptions.js';

/** Checks what a caller sends for an entity. */
export class InputValidator {
  private constructor(
    private readonly fields: Fields,
    private readonly options: ValidateOptions,
  ) {}

  static of(fields: Fields, options: ValidateOptions = {}): InputValidator {
    return new InputValidator(fields, options);
  }

  requires(field: Field): boolean {
    if (!this.options.byServer && Boundary.of(field).in === 'closed') return false;

    return !Axes.admitsAbsence(field);
  }

  validate(input: unknown): ValidationResult<Record<string, unknown>> {
    if (!isObject(input)) {
      return {
        success: false,
        errors: [{ path: [], message: InputRefusal.notAnObject }],
      };
    }

    const errors: ValidationError[] = this.unknownIn(input);
    const row: Record<string, unknown> = {};
    const mayBeStored = this.mayBeStored(input);

    for (const [key, field] of Object.entries(this.fields)) {
      const verdict = this.admit(field, input[key], mayBeStored);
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

  /** What a change leaves out stays: of the row itself, or of an entity inside that its key tells from another. */
  private mayBeStored(input: Record<string, unknown>): boolean {
    if (!this.options.patch || !this.options.isPart) return this.options.patch ?? false;

    return Object.entries(this.fields).some(([name, field]) => Role.of(field).primary && input[name] !== undefined);
  }

  private admit(field: Field, value: unknown, mayBeStored: boolean): Verdict | undefined {
    if (value === undefined) return mayBeStored || !this.requires(field) ? undefined : { message: InputRefusal.required };

    if (!this.options.byServer && Boundary.of(field).in === 'closed') return { message: InputRefusal.readOnly };
    if (Role.of(field).relation?.kind === 'many') return { message: InputRefusal.readOnly };
    const { patch, byServer, isPart } = this.options;
    if (patch && !byServer && !isPart && Lifecycle.of(field).update === 'forbidden') return { message: InputRefusal.immutable };

    const validator = FieldValueValidator.of(field, this.options);

    return isPart ? validator.validate(value) : validator.parse(value);
  }
}
