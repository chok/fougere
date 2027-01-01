/** How a file of a project is imported: by the runtime, or by what a host puts in its place, such as jiti. */
export type ModuleLoader = (
  filePath: string,
  options?: { fresh?: boolean },
) => Promise<Record<string, unknown>>;

/**
 * How `jiti` imports the files of a project. With `interopDefault`, two files that import each other each see an object
 * around the other's class, and `ref(() => Order)` names no entity.
 */
export const JITI_OPTIONS = { interopDefault: false };
