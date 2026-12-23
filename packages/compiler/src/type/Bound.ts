import type ts from '@typescript/typescript6';

/** What a type parameter stands for: the type written for it, read where it was written. */
export type Bound = ReadonlyMap<ts.Symbol, { node: ts.TypeNode; within: Bound }>;

export const UNBOUND: Bound = new Map();
