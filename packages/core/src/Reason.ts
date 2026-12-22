/** One thing that stops a boot, in the terms of whoever has to fix it. */
export interface Reason {
  /**
   * The rule, by a name that does not move.
   * Ex: `port-implemented-twice`.
   */
  code: string;
  /**
   * What it is about.
   * Ex: `PostHandler.publish`, or `sources.main` of the config.
   */
  subject?: string;
  /** The frond it belongs to, when whoever says it knows. */
  frond?: string;
  /** What does not hold, and what to write instead. */
  message: string;
  /** Where to go and look. */
  filePath?: string;
  /** The underlying failure, kept whole. */
  cause?: unknown;
}
