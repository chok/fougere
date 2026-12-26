/** One frond reaching another, read from what its handlers ask for and announce rather than from a call. */
export interface DeclaredEdge {
  from: string;
  to: string;
  /** The events that reach it, absent when it is only called. */
  events?: string[];
}
