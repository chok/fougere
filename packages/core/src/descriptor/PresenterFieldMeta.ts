import type { DeclaredOutput, DeclaredParams } from '../wire/DeclaredType.js';

/** What TypeScript erases of a method of a presenter, which is a computed field unless it is private. */
export interface PresenterFieldMeta {
  name: string;
  /** `private` or `protected`: a helper, which no caller reads. */
  isPrivate?: true;
  /**
   * What it answers for one row, written as an operation writes it.
   * Ex: `'string'`, `OrderItem`, `[OrderItem]`.
   */
  output?: DeclaredOutput;
  /** The declared parameters AFTER the rows. */
  params?: DeclaredParams;
}
