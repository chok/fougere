export interface ValidateOptions {
  /** A change: what is absent stays as it is. */
  patch?: boolean;
  /** The server writes: a `readOnly` or an immutable field is its to fill, and a required one is asked of it. */
  byServer?: boolean;
}
