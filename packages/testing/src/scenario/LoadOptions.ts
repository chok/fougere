export interface LoadOptions {
  /** Where the calls go. The RPC facade of a running app. */
  facade?: string;
  /** The topology statement, so an op that crosses a process is given the time to. */
  remotes?: Record<string, string>;
  /** Values the generator cannot invent, by entity name — the id of a row an operation names, or a `ref()` points at. */
  given?: Record<string, Record<string, unknown>>;
}
