/** What each exporter of this process would send now, for a host that has to ask. */
export class Flushes {
  private static readonly all = new Set<{ send: () => Promise<void> }>();

  static add(send: () => Promise<void>): () => void {
    const flush = { send };
    Flushes.all.add(flush);

    return () => { Flushes.all.delete(flush); };
  }

  /** Every one is asked, and the refusals come together. */
  static async run(): Promise<void> {
    const outcomes = await Promise.allSettled([...Flushes.all].map(({ send }) => send()));
    const reasons = outcomes.filter((outcome) => outcome.status === 'rejected').map(({ reason }) => reason as unknown);
    if (reasons.length > 0) throw new AggregateError(reasons, 'telemetry flush');
  }
}
