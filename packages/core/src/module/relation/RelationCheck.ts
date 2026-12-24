/**
 * A `ref()` as the guard asks of it: its target read before the write, unless the database holds the two together.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export interface RelationCheck {
  /** The field carrying the key — `authorId`. */
  field: string;
  /** What it points at, as the boot files it — `user`. */
  target: string;
  /** True when the target's rows are in another source than the namer's. */
  inAnotherSource: boolean;
  /** True when the write and the release of the target can wait for each other. */
  isLocked: boolean;
  /** Whether the database refuses the write itself; its target is then read only to say which row was missing. */
  isKept?(): boolean;
  /** Which of these keys no row answers. */
  missing(keys: readonly unknown[]): Promise<readonly unknown[]>;
}
