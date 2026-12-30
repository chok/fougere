import type { Format } from '../lib/Format.js';
import type { Field } from '../field/Field.js';
import type { ValidationError } from '../lib/ValidationError.js';

/** What a package writes to add an axis to a field. */
export interface Axis {
  readonly format: Format;

  /**
   * What a format cannot check.
   * Ex: that `role.relation.to` is a function.
   */
  refusals?(value: unknown, declaration: Record<string, unknown>): ValidationError[];

  admitsAbsence?(field: Field): boolean;
}
