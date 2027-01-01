/** What an emitter injects; partial, because announcing fills the event's `created()` fields. */
export type Emit<T, A = never> = (event: Partial<T>) => Promise<A[]>;

/** Whether an op is called by an announcement, through an `Event<T>`. */
export function listens(op: {
  binding?: readonly { source: { kind: string } }[];
}): boolean {
  return (op.binding ?? []).some(({ source }) => source.kind === 'event');
}
