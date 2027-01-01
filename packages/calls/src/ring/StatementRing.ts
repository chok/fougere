import { Ring } from './Ring.js';

/** One statement as the panel shows it, never the values it was given. */
export interface Statement {
  seq: number;
  /** The call that waited for it. */
  call?: number;
  storage: string;
  sql: string;
  /** What it read or wrote. */
  subject: string;
  verb: string;
  parameters: number;
  ms: number;
  failed: boolean;
  /** When it ended. */
  at: number;
}

export class StatementRing extends Ring<Statement> {
  record(statement: Omit<Statement, 'seq' | 'call'>, call?: number): void {
    this.add({
      ...statement,
      at: performance.timeOrigin + performance.now(),
      ...(call !== undefined && { call }),
    });
  }
}
