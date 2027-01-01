import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createJiti } from 'jiti';
import {
  Conventions,
  Topology,
  type ConventionsInput,
  type ScanResult,
} from '@fougere/core';
import {
  JITI_OPTIONS,
  FacadeModule,
  NamesModule,
  FACADE,
  Project,
  NAMES,
  ProjectFile,
} from '@fougere/core/node';
import { Scan } from '../scan/Scan.js';
import { Statement } from './Statement.js';

/** What a scan writes under `.fougere/`, for the boot, for TypeScript and for the editor. */
export class GeneratedFiles {
  /** Where the fronds are written for a project with no `fronds.ts`. */
  readonly fronds: string;

  private constructor(
    private readonly root: string,
    readonly scan: ScanResult,
  ) {
    this.fronds = join(root, '.fougere', 'fronds.generated.ts');
  }

  static async scan(
    root: string,
    conventions?: ConventionsInput,
  ): Promise<GeneratedFiles> {
    return new GeneratedFiles(root, await new Scan(root, conventions).read());
  }

  /** Every file a host needs when it starts, from one scan, the project's aliases read first. */
  static async writeAll(root: string): Promise<void> {
    GeneratedFiles.loadWith({});
    const project = new Project(root);
    const config = await project.config();
    GeneratedFiles.loadWith(await project.aliases(new Conventions(config.conventions)));

    const files = await GeneratedFiles.scan(root, config.conventions);
    await files.writeFronds();
    await files.write(
      FACADE,
      FacadeModule.fromScan(files.scan, {
        outFile: join(root, FACADE),
        remotes: new Topology(config).addresses(),
      }).text,
    );
    await files.write(NAMES, new NamesModule(files.scan).text);
  }

  async writeFronds(): Promise<void> {
    await this.write(
      join('.fougere', 'fronds.generated.ts'),
      new Statement(this.scan, this.fronds).render(),
    );
  }

  /** Moved into place once written, so whoever reads it meanwhile finds the one before. */
  private async write(path: string, content: string): Promise<void> {
    const file = join(this.root, path);
    const draft = `${file}.${randomUUID()}`;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(draft, content);
    await rename(draft, file);
  }

  private static loadWith(alias: Record<string, string>): void {
    const jiti = createJiti(import.meta.url, { ...JITI_OPTIONS, alias });
    ProjectFile.loader = (filePath: string) => jiti.import(filePath);
  }
}
