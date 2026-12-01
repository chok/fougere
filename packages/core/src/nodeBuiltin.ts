/** A Node builtin when this runtime hands one over, read at run time so that no bundle names it. */
export function nodeBuiltin<Module>(id: string): Module | undefined {
  const process = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;

  return process?.getBuiltinModule?.(id) as Module | undefined;
}
