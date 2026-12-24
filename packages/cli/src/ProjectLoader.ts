import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveConventions, type Conventions } from '@fougere/core';
import { JITI_OPTIONS, frondAliases, loadConfig, setModuleLoader } from '@fougere/core/node';

/** How the TypeScript of a project is imported: by jiti, `@fronds/<name>` included. */
export class ProjectLoader {
  /**
   * Installs it for this process, and answers the conventions of the project.
   * `from` is where a package is looked for, the project unless said.
   */
  static async install(root: string, { from = pathToFileURL(resolve(root) + sep).href } = {}): Promise<Conventions> {
    const { createJiti } = await import('jiti');
    const use = (options: Parameters<typeof createJiti>[1]): void => {
      const jiti = createJiti(from, { ...JITI_OPTIONS, ...options });
      setModuleLoader((path) => jiti.import(path) as Promise<Record<string, unknown>>);
    };

    use({});
    const conventions = resolveConventions((await loadConfig(root)).conventions);
    use({ alias: await frondAliases(root, conventions) });

    return conventions;
  }

  /** The files of the project are read again at their next import, each one once: two entities naming each other stay one class each. */
  static forget(root: string): void {
    const { cache } = createRequire(import.meta.url);
    const project = realpathSync(root) + sep;
    const installed = `${sep}node_modules${sep}`;
    for (const path of Object.keys(cache)) {
      if (path.startsWith(project) && !path.slice(project.length - 1).includes(installed)) delete cache[path];
    }
  }
}
