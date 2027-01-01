import type { DeclaredOutput, DeclaredParams } from '../wire/DeclaredType.js';

/** What TypeScript erases of a presenter's computed field. */
export interface PresenterFieldMeta {
  name: string;
  /**
   * What it answers for one row, written as an operation writes it.
   * Ex: `'string'`, `OrderItem`, `[OrderItem]`.
   */
  output?: DeclaredOutput;
  /** The declared parameters AFTER the rows. */
  params?: DeclaredParams;
}
