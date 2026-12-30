import type { Verdict } from '../../lib/Verdict.js';

/** Must also accept a value it already converted: it may be asked twice. */
export type Decoder = (value: unknown) => Verdict;
