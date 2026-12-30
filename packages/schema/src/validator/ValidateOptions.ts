export interface ValidateOptions {
  patch?: boolean;
  /** The server writes: it may fill what a caller may not. */
  byServer?: boolean;
}
