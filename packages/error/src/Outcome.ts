import { FougereError } from './FougereError.js';
import { OutageError, PublicError } from './PublicError.js';

/** How a step ended: a refusal its caller may read is an answer, and only an `error` is worth waking somebody for. */
export type Outcome = 'ok' | 'refused' | 'error';

/** What a thrown value says of the step it ended. */
export function outcomeOf(thrown: unknown): { outcome: Outcome; error: string } {
  const outcome = thrown instanceof PublicError && !(thrown instanceof OutageError) ? 'refused' : 'error';
  const { code, name } = (thrown ?? {}) as { code?: unknown; name?: unknown };

  return { outcome, error: thrown instanceof FougereError || typeof code === 'string' ? String(code) : String(name ?? 'error') };
}
