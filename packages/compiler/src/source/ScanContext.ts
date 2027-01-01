import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { Dirent } from 'node:fs';
import type { Diagnostic } from '@fougere/core';
import { ErrorClasses } from './ErrorClasses.js';
import { Modules } from '../program/Modules.js';
import { ScannedClass } from './ScannedClass.js';
import { TypePrograms } from '../program/TypePrograms.js';

/** What one scan holds while it runs, and nothing of another: its files, as TypeScript and as Node read them, and what it found. */
export class ScanContext {
  readonly modules = new Modules();

  readonly errorClasses = new ErrorClasses(this);

  readonly programs: TypePrograms;

  readonly diagnostics: Diagnostic[] = [];

  constructor(root: string) {
    this.programs = new TypePrograms(root);
  }

  record(diagnostic: Diagnostic): void {
    this.diagnostics.push(diagnostic);
  }

  classIn(filePath: string): ScannedClass {
    return ScannedClass.in(filePath, this.programs, this.modules);
  }

  /** What a file exports by default. */
  async defaultOf(filePath: string): Promise<unknown> {
    return (await this.modules.load(filePath)).default;
  }

  async directories(path: string): Promise<string[]> {
    return (await this.entriesOf(path))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  }

  /** The source files of a directory, none when it is not there. */
  async files(path: string): Promise<string[]> {
    return (await this.entriesOf(path))
      .filter(
        (entry) =>
          entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.js')),
      )
      .map((entry) => join(path, entry.name));
  }

  private async entriesOf(path: string): Promise<Dirent[]> {
    try {
      return await readdir(path, { withFileTypes: true });
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException)?.code === 'ENOENT') return [];
      this.record({
        severity: 'blocking',
        code: 'directory-unreadable',
        filePath: path,
        message:
          'This directory could not be read, so what it declares is missing from the app.',
        cause,
      });

      return [];
    }
  }
}
