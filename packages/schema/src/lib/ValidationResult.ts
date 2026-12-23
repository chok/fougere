import type { ValidationError } from './ValidationError.js';

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: ValidationError[] };

/**
 * A path written for a message.
 * Ex: `['addr', 'street']` → `addr.street`.
 */
export const dotted = (path: readonly string[]): string => path.join('.');
