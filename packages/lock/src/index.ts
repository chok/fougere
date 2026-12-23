/** @fougere/lock — a `ref()` across two databases, held while both sides move. */
import type { Extension } from '@fougere/core';
import FougereTarget, { FOUGERE_TARGET } from './FougereTarget.js';
import { SourceMarks } from './SourceMarks.js';

/**
 * Makes a write naming a row and the deletion of that row wait for each other, when two databases hold them.
 * Ex: `platform: [lock()]`.
 *
 * Documented: [several databases](https://fougere.dev/docs/data/several-databases#when-a-write-and-a-deletion-meet).
 */
export function lock(): Extension {
  return {
    name: 'lock',
    targetLocks: {
      table: { name: FOUGERE_TARGET, entityClass: FougereTarget },
      open: (sources) => new SourceMarks(sources),
    },
  };
}
