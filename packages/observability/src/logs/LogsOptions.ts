import type { LogRecord } from '@fougere/core';
import type { ExportOptions } from '../export/ExportOptions.js';

export interface LogsOptions extends ExportOptions {
  /** Drop anything below this level before it leaves the process. */
  minimum?: LogRecord['level'];
}
