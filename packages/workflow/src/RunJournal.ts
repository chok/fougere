import type { Call, Journal } from '@fougere/core';
import LaterRepository from './LaterRepository.js';
import RunRepository from './RunRepository.js';

/** The journal core asks for, answered by a row. */
export default class RunJournal implements Journal {
  constructor(
    private runs: RunRepository,
    private later: LaterRepository,
  ) {}

  keep(call: Call, runAt: number): Promise<void> {
    return this.later.keep(call, runAt);
  }

  open(entity: string, key: string): Promise<'taken' | 'busy'> {
    return this.runs.open(entity, key, DRIVER);
  }

  close(entity: string, key: string): Promise<void> {
    return this.runs.close(entity, key);
  }

  leave(entity: string, key: string): Promise<void> {
    return this.runs.leave(entity, key);
  }
}

/** What this process calls itself while it drives a run: a process id is 1 in every container. */
const DRIVER = crypto.randomUUID();
