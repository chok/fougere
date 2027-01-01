import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

/** A directory of files a project starts from. */
export class Template {
  constructor(readonly directory: string) {}

  exists(): boolean {
    return existsSync(this.directory);
  }

  /** The directories right under it, by name. */
  names(): string[] {
    return this.exists()
      ? readdirSync(this.directory, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map(({ name }) => name)
      : [];
  }

  /** Copies every file but `except`, each one passed through `rewrite` when there is one. */
  copyTo(
    destination: string,
    { except, rewrite }: { except?: string; rewrite?: (text: string) => string } = {},
  ): void {
    mkdirSync(destination, { recursive: true });
    for (const file of this.files().filter((one) => one !== except)) {
      const from = join(this.directory, file);
      const to = join(destination, file.replace(/_gitignore$/, '.gitignore'));
      mkdirSync(dirname(to), { recursive: true });
      if (rewrite) writeFileSync(to, rewrite(readFileSync(from, 'utf8')));
      else copyFileSync(from, to);
    }
  }

  private files(directory = ''): string[] {
    return readdirSync(join(this.directory, directory), { withFileTypes: true }).flatMap(
      (entry) => {
        const path = join(directory, entry.name);

        return entry.isDirectory() ? this.files(path) : [path];
      },
    );
  }
}
