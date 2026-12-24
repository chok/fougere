import type { QueryEvent } from '@fougere/adapter-sql';

/** Every statement the process ran while `run` ran; refuses when `@fougere/adapter-sql` is absent. */
export async function statementsOf(run: () => Promise<unknown>): Promise<QueryEvent[]> {
  const { onQuery } = await import('@fougere/adapter-sql').catch(() => {
    throw new Error('[statementsOf] needs @fougere/adapter-sql. Install it.');
  });
  const statements: QueryEvent[] = [];
  const stop = onQuery((statement) => statements.push(statement));

  try {
    await run();
  } finally {
    stop();
  }

  return statements;
}
