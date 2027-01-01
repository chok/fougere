import { BootError } from '../BootError.js';
import type { LogLevel } from './LogLevel.js';

/** The level under which this process writes no line, one for every logger in it. */
export class LogThreshold {
  private static readonly LEVELS: readonly LogLevel[] = [
    'debug',
    'info',
    'warn',
    'error',
    'silent',
  ];

  private static current: LogLevel = LogThreshold.fromEnvironment() ?? 'info';

  static get level(): LogLevel {
    return LogThreshold.current;
  }

  static set level(level: LogLevel) {
    if (!LogThreshold.LEVELS.includes(level)) {
      throw new BootError({
        code: 'config-invalid',
        subject: 'logLevel',
        message: `Unknown log level: '${level}'. One of ${LogThreshold.LEVELS.join(', ')}.`,
      });
    }
    LogThreshold.current = level;
  }

  /** The level the PROCESS was started with. */
  static fromEnvironment(): LogLevel | undefined {
    const value =
      typeof process === 'undefined' ? undefined : process.env.FOUGERE_LOG_LEVEL;

    return LogThreshold.LEVELS.find((level) => level === value);
  }

  static admits(level: LogLevel): boolean {
    return (
      LogThreshold.LEVELS.indexOf(level) >=
      LogThreshold.LEVELS.indexOf(LogThreshold.current)
    );
  }
}
