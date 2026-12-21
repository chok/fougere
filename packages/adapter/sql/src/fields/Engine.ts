import type { DialectName } from '../dialect/DialectName.js';

/** The engines an entry may address: the dialects this adapter speaks, and nothing else. */
export const ENGINES = ['sqlite', 'pg', 'mysql', 'mssql'] as const;

/** `Listed`, or `never` when it leaves out one of `All`. */
type Exhaustive<All, Listed extends All> = [Exclude<All, Listed>] extends [never] ? Listed : never;

export type Engine = Exhaustive<DialectName, (typeof ENGINES)[number]>;
