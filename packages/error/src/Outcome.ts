import { Failure } from './Failure.js';
import { FougereError } from './FougereError.js';
import { OutageError } from './OutageError.js';
import { PublicError } from './PublicError.js';

/** How a step ended: a refusal its caller may read is an answer, and only an `error` is worth waking somebody for. */
export type Outcome = 'ok' | 'refused' | 'error';

/** What a thrown value says of the step it ended; a failure is named by its id too. */
export function outcomeOf(thrown: unknown): { outcome: Outcome; error: string; id?: string } {
  const outcome = thrown instanceof PublicError && !(thrown instanceof OutageError) ? 'refused' : 'error';
  const { code, name } = (thrown ?? {}) as { code?: unknown; name?: unknown };

  return {
    outcome,
    error: thrown instanceof FougereError || typeof code === 'string' ? String(code) : String(name ?? 'error'),
    ...(outcome === 'error' && { id: Failure.of(thrown).id }),
  };
}
