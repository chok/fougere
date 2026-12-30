import { createId } from '@paralleldrive/cuid2';
import { uuidv7 } from 'uuidv7';

import { Registry } from '@fougere/registry';

export type GeneratorRef = 'uuidv7' | 'uuid' | 'cuid2' | (string & {});

/**
 * The ways to make an id.
 * Ex: `Generators.term('nanoid', nanoid)`, then `primary({ generate: 'nanoid' })`.
 */
export const Generators = new Registry<() => string>(
  'generator',
  'export Generators.term(name, fn) from a file in vocabulary/',
  [
    ['uuidv7', uuidv7],
    ['uuid', () => globalThis.crypto.randomUUID()],
    ['cuid2', createId],
  ],
);

/** The generators that make UUIDs. */
export const UUID_GENERATORS: ReadonlySet<string> = new Set(['uuidv7', 'uuid']);
