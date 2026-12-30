import type { JSONSchema7TypeName } from 'json-schema';

/** The type of a field, where a date and a choice are not just a text. */
export type ShapeType =
  | Exclude<JSONSchema7TypeName, 'null' | 'string'>
  | 'text'
  | 'date'
  | 'choice';
