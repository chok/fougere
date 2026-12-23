import { entity, text, bool, optional } from '@fougere/schema';

/**
 * What a subscriber answers, and it is its OWN entity.
 *
 * A verdict shaped like the question would read as a transformation of it.
 */
export default class Verdict extends entity({
  from: text(),
  ok: bool(),
  /** Why not, when not. */
  because: optional(text()),
}) {}
