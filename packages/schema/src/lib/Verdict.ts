import type { ValidationError } from './ValidationError.js';

/** A value once accepted, or why it is refused. */
export type Verdict =
  | { value: unknown }
  | (Omit<ValidationError, 'path'> & { path?: ValidationError['path'] });
