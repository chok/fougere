import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  BootError,
  Findings,
  Logger,
  WITHOUT_GLOBAL_INSTALL,
  type CreateAppOptions,
  type FougereConfig,
} from '@fougere/core';
import { Project, ProjectFile } from '@fougere/core/node';

type Compiler = typeof import('@fougere/compiler');

/** The fronds and the vocabulary a project boots from, whoever wrote its `fronds.ts`. */
export class ProjectFronds {
  constructor(
    private readonly root: string,
    private readonly conventions?: FougereConfig['conventions'],
  ) {}

  async read(
    only?: readonly string[],
  ): Promise<Required<Pick<CreateAppOptions, 'fronds' | 'vocabulary'>>> {
    return new ProjectFile(
      new Project(this.root).frondsFile ?? (await this.generated()),
    ).appOptions(only);
  }

  /** The `fronds.ts` a scan writes; in production, the one the build left. */
  private async generated(): Promise<string> {
    const built = join(this.root, '.fougere', 'fronds.generated.ts');
    const isBuilt = existsSync(built);
    if (isBuilt && process.env.NODE_ENV === 'production') return built;

    const compiler = await this.compiler();
    if (compiler) return this.scanned(compiler);
    if (isBuilt) return built;

    throw new BootError({
      code: 'compiler-missing',
      message: `${this.root} has no fronds.ts and @fougere/compiler is not installed. Run \`fougere build\`, or install @fougere/compiler. ${WITHOUT_GLOBAL_INSTALL}`,
    });
  }

  private async scanned(compiler: Compiler): Promise<string> {
    const { file, diagnostics } = await compiler.writeAppOptions(
      this.root,
      this.conventions,
    );
    const findings = new Findings(new Logger('boot'));
    findings.push(...diagnostics);
    findings.settle();

    return file;
  }

  /** An optional peer: a project that wrote its own `fronds.ts`, or built it, has none. */
  private async compiler(): Promise<Compiler | undefined> {
    try {
      return await import('@fougere/compiler');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') throw error;

      return undefined;
    }
  }
}
