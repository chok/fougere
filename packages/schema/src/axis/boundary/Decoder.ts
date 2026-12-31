import type { Verdict } from '../../lib/Verdict.js';

/** What a caller sends, as the code reads it. */
export type Decoder = (value: unknown) => Verdict;
