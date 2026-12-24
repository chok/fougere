/** How a source file becomes a module — one registry, two readers. */
import { pathToFileURL } from 'node:url';

/** Module loader — can be swapped (e.g. */
export type ModuleLoader = (
  filePath: string,
  options?: { fresh?: boolean },
) => Promise<Record<string, unknown>>;

const defaultLoader: ModuleLoader = async (filePath, options) => {
  const url = pathToFileURL(filePath).href;

  return await import(options?.fresh ? `${url}?v=${Date.now()}` : url);
};

let activeLoader: ModuleLoader = defaultLoader;

/**
 * How `jiti` imports the files of a project. With `interopDefault`, two files that import each other each see an object
 * around the other's class, and `ref(() => Order)` names no entity.
 */
export const JITI_OPTIONS = { interopDefault: false };

/** Override the module loader used by the scanner (e.g. for jiti/tsx support). */
export function setModuleLoader(loader: ModuleLoader): void {
  activeLoader = loader;
}

/** Used by config-loader to load fougere.config.ts via the same TS-aware loader. */
export function getModuleLoader(): ModuleLoader {
  return activeLoader;
}
