import type { Verdict } from '../../lib/Verdict.js';

/** Turns a wire value into a domain value, and accepts a value it already produced. */
export type Decoder = (value: unknown) => Verdict;
