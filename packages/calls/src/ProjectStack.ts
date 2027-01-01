import { relative, sep } from 'node:path';

/** Where an error went through the files of the project, which is what its author can read. */
export class ProjectStack {
  constructor(
    private readonly thrown: unknown,
    private readonly root = process.cwd(),
  ) {}

  /** The first of them and its line, `undefined` when it never went through any. */
  place(): string | undefined {
    const stack = this.thrown instanceof Error ? (this.thrown.stack ?? '') : '';
    const [, file, line] =
      [...stack.matchAll(/(?:file:\/\/)?(\/[^():\n]+):(\d+):\d+/g)].find(([, path]) =>
        this.isOfProject(path!),
      ) ?? [];

    return file && `${relative(this.root, file)}:${line}`;
  }

  private isOfProject(path: string): boolean {
    return path.startsWith(this.root + sep) && !path.includes(`${sep}node_modules${sep}`);
  }
}
