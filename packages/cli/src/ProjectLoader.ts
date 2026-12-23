import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveConventions, type Conventions } from '@fougere/core';
import { frondAliases, loadConfig, setModuleLoader } from '@fougere/core/node';

/** How the TypeScript of a project is imported: by jiti, `@fronds/<name>` included. */
export class ProjectLoader {
  /**
   * Installs it for this process, and answers the conventions of the project.
   * `from` is where a package is looked for, the project unless said; `fresh` reads every file again.
   */
  static async install(root: string, { from = pathToFileURL(resolve(root) + sep).href, fresh = false } = {}): Promise<Conventions> {
    const { createJiti } = await import('jiti');
    const use = (options: Parameters<typeof createJiti>[1]): void => {
      const jiti = createJiti(from, { interopDefault: true, ...options });
      setModuleLoader((path) => jiti.import(path) as Promise<Record<string, unknown>>);
    };

    use({});
    const conventions = resolveConventions((await loadConfig(root)).conventions);
    use({ alias: await frondAliases(root, conventions), ...(fresh ? { moduleCache: false } : {}) });

    return conventions;
  }
}
