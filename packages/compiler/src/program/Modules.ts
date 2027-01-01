import type ts from '@typescript/typescript6';
import { ProjectFile } from '@fougere/core/node';
import { Origin } from './Origin.js';

type Exports = Record<string, unknown>;

/** The files of one scan as Node runs them, each loaded once: a class loaded twice is two classes. */
export class Modules {
  private readonly modules = new Map<string, Promise<Exports>>();

  load(filePath: string): Promise<Exports> {
    const known = this.modules.get(filePath) ?? new ProjectFile(filePath).load();
    this.modules.set(filePath, known);

    return known;
  }

  /** The value of the name a declaration exports — from the `.js` beside it where that file is a `.d.ts`. */
  async valueOf({ name, declarations }: ts.Symbol): Promise<unknown> {
    const declaredIn = declarations?.[0]?.getSourceFile().fileName;
    if (!declaredIn) return undefined;

    const filePath = declaredIn.replace(/\.d\.([cm]?)ts$/, '.$1js');
    const exports = await this.load(filePath).catch((): Exports => ({}));
    const [exportName, value] = Object.entries(exports).find(([one]) => one === name) ??
      Object.entries(exports).find(
        ([, one]) => typeof one === 'function' && one.name === name,
      ) ?? [name, undefined];
    if (value !== null && (typeof value === 'object' || typeof value === 'function'))
      Origin.recordExport(value, exportName, filePath);

    return value;
  }
}
