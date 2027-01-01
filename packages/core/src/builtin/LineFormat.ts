import type { Rendered } from './Rendered.js';

/** A log line as the console prints it. */
export class LineFormat {
  private static readonly RESET = '\x1b[0m';

  private static readonly STYLES: Record<
    Rendered['level'],
    { badge: string; color: string }
  > = {
    debug: { badge: 'DBG', color: '\x1b[90m' },
    info: { badge: 'INF', color: '\x1b[32m' },
    warn: { badge: 'WRN', color: '\x1b[33m' },
    error: { badge: 'ERR', color: '\x1b[31m' },
  };

  constructor(private readonly isColored = LineFormat.isColorSupported()) {}

  /** `NO_COLOR` and `FORCE_COLOR` decide, then whether a terminal reads the output. */
  static isColorSupported(): boolean {
    if (typeof process === 'undefined' || process.env.NO_COLOR) return false;

    return process.env.FORCE_COLOR === '1' || process.stdout?.isTTY === true;
  }

  format({ level, name, message, args, at, during }: Rendered): {
    method: Rendered['level'];
    text: unknown[];
  } {
    const { badge, color } = LineFormat.STYLES[level];
    const time = this.timeOf(at);
    const inside = during ? ` (${this.operationSeenFrom(name, during)})` : '';
    const prefix = this.isColored
      ? `${this.paint('\x1b[2m', time)} ${this.paint(`${color}\x1b[1m`, badge)} ${this.paint('\x1b[35m', name)}${this.paint('\x1b[90m', inside)}`
      : `${time} ${badge} [${name}]${inside}`;

    return { method: level, text: [prefix, message, ...(args ?? [])] };
  }

  private paint(color: string, text: string): string {
    return `${color}${text}${LineFormat.RESET}`;
  }

  /** The operation a line was written during, without the class when the logger already names it. */
  private operationSeenFrom(name: string, during: string): string {
    const dot = during.lastIndexOf('.');

    return name.endsWith(`:${during.slice(0, dot)}`) ? during.slice(dot + 1) : during;
  }

  private timeOf(at: number | Date): string {
    const date = new Date(at);
    const padded = (value: number, length = 2) => String(value).padStart(length, '0');
    const time = [date.getHours(), date.getMinutes(), date.getSeconds()]
      .map((value) => padded(value))
      .join(':');

    return `${time}.${padded(date.getMilliseconds(), 3)}`;
  }
}
