import type { Verdict } from '../../lib/Verdict.js';

export type Decoder = (value: unknown) => Verdict;
