import {
  BootError,
  Fronds,
  WITHOUT_GLOBAL_INSTALL,
  type Conventions,
  type ScanResult,
} from '@fougere/core';
import { Project, ProjectFile } from '@fougere/core/node';

/** The fronds of a project: those its `fronds.ts` states, or those the scan finds and writes into one. */
export class ProjectFronds {
  private constructor(
    readonly scan: ScanResult,
    /** The `fronds.ts` the project wrote, when it did. */
    readonly file: string | undefined,
    /** The `fronds.ts` the scan writes for a project that has none. */
    readonly statement: string,
  ) {}

  static async in(root: string, conventions: Conventions): Promise<ProjectFronds> {
    const file = new Project(root).frondsFile;

    return file === undefined
      ? ProjectFronds.fromScan(root, conventions)
      : ProjectFronds.fromFile(root, file);
  }

  private static async fromFile(root: string, file: string): Promise<ProjectFronds> {
    const { fronds } = await new ProjectFile(file).appOptions();

    return new ProjectFronds(
      { root, fronds: Fronds.list(fronds), diagnostics: [] },
      file,
      '',
    );
  }

  private static async fromScan(
    root: string,
    conventions: Conventions,
  ): Promise<ProjectFronds> {
    const compiler = await ProjectFronds.compilerFor(root);
    const scan = await compiler.scanProject(root, undefined, conventions);

    return new ProjectFronds(scan, undefined, compiler.emitAppOptions(scan));
  }

  private static async compilerFor(
    root: string,
  ): Promise<typeof import('@fougere/compiler')> {
    try {
      return await import('@fougere/compiler');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') throw error;
      throw new BootError({
        code: 'compiler-missing',
        message: `${root} has no fronds.ts and @fougere/compiler is not installed. Run \`fougere build\`, or install @fougere/compiler. ${WITHOUT_GLOBAL_INSTALL}`,
      });
    }
  }
}
