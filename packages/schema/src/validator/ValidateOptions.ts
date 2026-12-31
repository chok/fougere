export interface ValidateOptions {
  patch?: boolean;
  /** The server writes: it may fill what a caller may not. */
  byServer?: boolean;
  /** The row is inside a value already judged whole; whether a change finds it stored is `RowLifecycle`'s to say. */
  isPart?: boolean;
  /** That value is refused, and its parts say why in our words. */
  isRefused?: boolean;
}
