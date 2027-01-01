import { LineData, type LogRecord } from '@fougere/core';
import { Ring } from './Ring.js';

/** One line this process wrote. */
export interface Line {
  seq: number;
  /** The call it was written inside. */
  call?: number;
  level: LogRecord['level'];
  name: string;
  message: string;
  /** As they were when the line was written, and not what they became. */
  args: string[];
  at: number;
}

export class LineRing extends Ring<Line> {
  record({ level, name, message, args, at }: LogRecord, call?: number): void {
    this.add({
      ...(call !== undefined && { call }),
      level,
      name,
      message,
      args: args.map(LineData.text),
      at,
    });
  }
}
