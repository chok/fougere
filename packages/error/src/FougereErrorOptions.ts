export interface FougereErrorOptions {
  cause?: unknown;
  /** What else its reader can use — the fields refused, the seats left. */
  details?: unknown;
  /** The operation that refused, filled by the facade when nobody says it. */
  address?: string;
  operation?: string;
  /** The failure it is, when another process already named it. */
  id?: string;
}
