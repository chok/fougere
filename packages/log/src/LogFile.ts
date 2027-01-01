import { appendFile } from 'node:fs/promises';

/** A file lines are added to, one JSON object each, in the order they were written. */
export class LogFile {
  /** The line before, since two written at once land in any order. */
  private last: Promise<void> = Promise.resolve();

  constructor(readonly path: string) {}

  append(line: unknown): Promise<void> {
    const written = this.last.then(() =>
      appendFile(this.path, `${JSON.stringify(line)}\n`, 'utf8'),
    );
    this.last = written.catch(() => undefined);

    return written;
  }

  /** The path as one word, which names what writes there. Ex: `lines_jsonl`. */
  get word(): string {
    return this.path.replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, '');
  }
}
