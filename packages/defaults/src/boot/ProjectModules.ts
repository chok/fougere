import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { JITI_OPTIONS, BUILD, ProjectFile, type ModuleLoader } from '@fougere/core/node';

type Imported = Record<string, unknown>;
type Import = (id: string) => Promise<Imported>;

/** Imports what `fronds:` names from the project, where its packages are installed, or from what `fougere build` wrote. */
export class ProjectModules {
  private importing?: Promise<Import>;

  constructor(
    private readonly root: string,
    private readonly built?: string,
  ) {}

  readonly load: ModuleLoader = async (id, options) => {
    const isFile = id.startsWith('.') || id.startsWith('/');
    if (isFile && !this.built) return ProjectFile.loader(id, options);

    this.importing ??= this.built ? this.importBuilt(this.built) : this.importInstalled();

    return (await this.importing)(id);
  };

  private async importBuilt(built: string): Promise<Import> {
    const { default: table } = (await import(
      pathToFileURL(join(built, BUILD.modules)).href
    )) as { default: Record<string, () => Promise<Imported>> };

    return (id) => table[id]?.() ?? ProjectFile.loader(id);
  }

  private async importInstalled(): Promise<Import> {
    const { createJiti } = await import('jiti');
    const jiti = createJiti(pathToFileURL(resolve(this.root) + sep).href, JITI_OPTIONS);

    return (id) => {
      const url = jiti.esmResolve(id);

      return (
        /\.[cm]?tsx?$/.test(url) ? jiti.import(id) : import(url)
      ) as Promise<Imported>;
    };
  }
}
