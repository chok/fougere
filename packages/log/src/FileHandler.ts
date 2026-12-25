import type { Fact, LogLine } from '@fougere/core';
import type { LogFile } from './LogFile.js';

/** One JSON object per line, appended to a file — the shape a collector tails. */
export default class FileHandler {
  constructor(private readonly file: LogFile) {}

  /** Append one line. */
  record(line: Fact<LogLine>): Promise<void> {
    return this.file.append(line);
  }
}
