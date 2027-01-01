import { join } from 'node:path';
import { Conventions, type ConventionsInput, type ScanResult } from '@fougere/core';
import { Fronds } from '@fougere/core/descriptor';
import { Project } from '@fougere/core/node';
import { FrondScan } from '../frond/FrondScan.js';
import { ScanContext } from '../source/ScanContext.js';

/** A project read from its sources: every frond under `fronds/`, and the words they bring. */
export class Scan {
  private readonly conventions: Conventions;

  private readonly context: ScanContext;

  constructor(
    private readonly root: string,
    conventions?: ConventionsInput,
  ) {
    this.conventions = new Conventions(conventions);
    this.context = new ScanContext(root);
  }

  /** Reads all of it, and keeps the fronds of `only`. */
  async read(only?: readonly string[]): Promise<ScanResult> {
    const directory = join(this.root, this.conventions.fronds);
    const names = new Project(this.root).frondDirectories(this.conventions).names();
    const directories = await this.context.directories(directory);
    await this.coverSources(directories.map((name) => join(directory, name)));

    const scans = directories.map((name) => {
      const frond = names.get(name) ?? name;

      return new FrondScan(
        frond,
        { path: join(directory, name), package: this.conventions.packageOf(frond) },
        this.conventions,
        this.context,
      );
    });
    const read = await Promise.all(
      scans.map(async (scan) => ({
        vocabulary: await scan.vocabulary(),
        frond: await scan.read(),
      })),
    );
    const vocabulary = read.flatMap((one) => one.vocabulary);
    const fronds = read.map((one) => one.frond);

    return {
      root: this.root,
      fronds: Fronds.list(
        only ? fronds.filter((frond) => only.includes(frond.name)) : fronds,
      ),
      diagnostics: this.context.diagnostics,
      ...(vocabulary.length > 0 ? { vocabulary } : {}),
    };
  }

  private async coverSources(fronds: readonly string[]): Promise<void> {
    const files = await Promise.all(
      fronds.flatMap((frond) =>
        this.conventions.directories.map((dir) => this.context.files(join(frond, dir))),
      ),
    );
    this.context.programs.cover(files.flat());
  }
}
