import type { FieldName } from './FieldName.js';
import type { Fields } from './Fields.js';

export type FieldGroups<TFields extends Fields> =
  readonly (readonly FieldName<TFields>[])[];
