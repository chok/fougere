import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Conventions } from '@fougere/core';
import { JITI_OPTIONS, Project, ProjectFile } from '@fougere/core/node';

/** How the TypeScript of a project is imported: by jiti, `@fronds/<name>` included. */
export class ProjectLoader {
  /**
   * Installs it for this process, and answers the conventions of the project.
   * `from` is where a package is looked for, the project unless said.
   */
  static async install(
    root: string,
    { from = pathToFileURL(resolve(root) + sep).href } = {},
  ): Promise<Conventions> {
    const { createJiti } = await import('jiti');
    const use = (options: Parameters<typeof createJiti>[1]): void => {
      const jiti = createJiti(from, { ...JITI_OPTIONS, ...options });
      ProjectFile.loader = (path) => jiti.import(path);
    };

    use({});
    const project = new Project(root);
    const conventions = await project.conventions();
    use({ alias: await project.aliases(conventions) });

    return conventions;
  }
}
