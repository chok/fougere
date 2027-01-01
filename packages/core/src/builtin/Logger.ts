import { FougereError } from '@fougere/error';
import { ErrorFormat } from './ErrorFormat.js';
import type { LineBuffer } from './LineBuffer.js';
import { LineData } from './LineData.js';
import { LineFormat } from './LineFormat.js';
import type { LoggerOptions } from './LoggerOptions.js';
import type { LogLevel } from './LogLevel.js';
import type { LogRecord } from './LogRecord.js';
import { LogThreshold } from './LogThreshold.js';

/** Set the level for every logger in this process, at once. */
export function setLogLevel(level: LogLevel): void {
  LogThreshold.level = level;
}

/** What the level is now — the dual, so a reload can report what it changed. */
export function logLevel(): LogLevel {
  return LogThreshold.level;
}

export class Logger {
  protected name: string;
  protected color: boolean;
  protected lineBuffer?: LineBuffer;
  protected during?: () => string | undefined;

  /**
   * A name, or the logger it stands in front of.
   * Ex: `new Logger('app')`, `super(inner)`.
   */
  constructor(prefix?: string | Logger, options?: Omit<LoggerOptions, 'name'>) {
    if (typeof prefix === 'object') {
      this.name = prefix.name;
      this.color = prefix.color;
      this.lineBuffer = prefix.lineBuffer;
      this.during = prefix.during;

      return;
    }
    this.name = prefix ?? 'app';
    this.color = options?.color ?? LineFormat.isColorSupported();
    this.lineBuffer = options?.lineBuffer;
    this.during = options?.during;
  }

  /** Create a child logger with a sub-name. It carries no level of its own either. */
  child(name: string): Logger {
    return new Logger(`${this.name}:${name}`, {
      color: this.color,
      ...(this.lineBuffer ? { lineBuffer: this.lineBuffer } : {}),
      ...(this.during ? { during: this.during } : {}),
    });
  }

  debug(msg: string, ...args: unknown[]) { this.log('debug', msg, args); }
  info(msg: string, ...args: unknown[])  { this.log('info', msg, args); }
  warn(msg: string, ...args: unknown[])  { this.log('warn', msg, args); }
  error(msg: string, ...args: unknown[]) { this.log('error', msg, args); }

  protected log(level: LogRecord['level'], message: string, given: unknown[]): void {
    const isPrinted = LogThreshold.admits(level);
    if (!isPrinted && !this.lineBuffer?.isOpen()) return;

    const args = given.flatMap((arg) => (arg instanceof FougereError ? new ErrorFormat(arg).parts() : [arg]));

    const during = this.during?.();
    const record: LogRecord = { level, name: this.name, message, args, at: Date.now(), ...(during ? { during } : {}) };
    this.lineBuffer?.push({ ...record, args: args.map((arg) => LineData.fromValue(arg)) });
    if (!isPrinted) return;

    const { method, text } = new LineFormat(this.color).format(record);
    console[method](...text);
  }
}
