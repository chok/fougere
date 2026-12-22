/** What an emitter injects; partial, because announcing fills the fact's `created()` fields. */
export type Emit<T, A = never> = (fact: Partial<T>) => Promise<A[]>;

/** Whether an op is called by an announcement, through a `Fact<T>` or a `Pipe<T>`. */
export function listens(op: { binding?: readonly { source: { kind: string } }[] }): boolean {
  return (op.binding ?? []).some(({ source }) => source.kind === 'fact' || source.kind === 'pipe');
}
