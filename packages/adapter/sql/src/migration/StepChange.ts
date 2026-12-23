/** What a step asks of a table beyond what it lacks. */
export type StepChange =
  | { kind: 'renameColumn'; table: string; from: string; to: string }
  | { kind: 'dropColumn'; table: string; column: string }
  /** `before` is what the column is called until this step renames it. */
  | { kind: 'widenColumn'; table: string; column: string; before: string };
