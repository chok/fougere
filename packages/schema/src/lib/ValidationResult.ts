import type { ValidationError } from './ValidationError.js';

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: ValidationError[] };

/** Ex: `['address', 'street']` gives `address.street`. */
export const dotted = (path: readonly string[]): string => path.join('.');
