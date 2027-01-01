import type ts from '@typescript/typescript6';

/** What a type parameter stands for: the type written for it, read where it was written. */
export type TypeArguments = ReadonlyMap<
  ts.Symbol,
  { node: ts.TypeNode; scope: TypeArguments }
>;

export const NO_TYPE_ARGUMENTS: TypeArguments = new Map();
