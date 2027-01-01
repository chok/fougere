import { ANONYMOUS_SCHEMA_NAME, type SchemaView } from '@fougere/schema';
import { anchorOf } from './anchorOf.js';

/** The schema an answer is stated with. */
export class AnswerSchema {
  constructor(private readonly schema: SchemaView) {}

  /** Whether what it does not say stays here: a view that holds no rows, or an object type. */
  isClosed(): boolean {
    return (
      this.schema.name === ANONYMOUS_SCHEMA_NAME || anchorOf(this.schema) !== this.schema
    );
  }
}
