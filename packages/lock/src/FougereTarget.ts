import { entity, primary, text } from '@fougere/schema';

/**
 * The mark of a row another source holds, kept by the source that names it: `live` while writes name it, `gone` once its release began.
 *
 * Documented: [several databases](https://fougere.dev/docs/data/several-databases).
 */
export default class FougereTarget extends entity({
  id: primary(text()),
  state: text(),
}) {}

/** The name it is registered under, spelled once. */
export const FOUGERE_TARGET = 'fougereTarget';
