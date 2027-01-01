import type { Tracer } from './Tracer.js';

/** Hands the tracer each statement this process runs, and answers the way to stop. */
export async function statementsUnder(
  tracer: Pick<Tracer, 'statement'>,
): Promise<() => void> {
  try {
    const { onQuery } = await import('@fougere/adapter-sql');

    return onQuery((statement) => tracer.statement(statement));
  } catch {
    return () => {};
  }
}
