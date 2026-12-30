import type { Fields } from './field/Fields.js';
import type { FieldGroups } from './field/FieldGroups.js';
import type { PreviousNames } from './entity/PreviousNames.js';
import type { EntityAdapters } from './entity/EntityAdapters.js';
import type { ValidationResult } from './lib/ValidationResult.js';
import type { ValidateOptions } from './validator/ValidateOptions.js';
import type { SchemaDerivation } from './SchemaDerivation.js';
import type { Values } from './field/Values.js';

export interface SchemaView<TFields extends Fields = Fields> {
  readonly name: string;
  readonly derivation?: SchemaDerivation;
  readonly previous?: PreviousNames<TFields>;
  /** Has rows of its own, where a view reads those of its entity. */
  readonly anchored?: boolean;
  getFields(): TFields;
  getAdapters(): EntityAdapters<TFields>;
  getUnique(): FieldGroups<TFields>;
  getIndex(): FieldGroups<TFields>;
  getOpts(): ValidateOptions;
  validate(input: unknown): ValidationResult<Values<TFields>>;
}
