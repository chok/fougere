/** The process that holds rows this one names, reached by the two readings core always serves. */
export interface Peer {
  /** Which of these keys no row answers over there — the write's question, asked across. */
  missing(entity: string, keys: readonly unknown[]): Promise<readonly unknown[]>;
  /** Whether an entity it knows names this one: a process none of whose rows can is left alone by a deletion. */
  names(entity: string): Promise<boolean>;
  /** Release a row over there: its rows go first, then the row, on its side of the wire. */
  release(entity: string, key: unknown, visited: readonly string[]): Promise<void>;
  /** Refuse, as a release would over there, answered with the targets leaving from then on. */
  refuses(
    entity: string,
    key: unknown,
    visited: readonly string[],
  ): Promise<readonly string[]>;
  /** The release of these targets is over: tell it over there. */
  forget(targets: readonly string[]): Promise<void>;
}
