import type { Subject } from './Subject.js';
import type { PresenterFieldMeta } from './PresenterFieldMeta.js';

/** A discovered presenter (computed fields for an entity's output). */
export interface PresenterEntry extends Subject {
  /** Entity name this presenter enriches (e.g. 'post' from PostPresenter). */
  entityName: string;
  /** Computed field names (method names on prototype). */
  fields: string[];
  fieldMeta: PresenterFieldMeta[];
}
