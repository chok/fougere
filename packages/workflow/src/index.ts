import { frond, JOURNAL, type Extension } from '@fougere/core';
import { Beat } from './Beat.js';
import Later from './Later.js';
import LaterRepository from './LaterRepository.js';
import Run from './Run.js';
import RunRepository from './RunRepository.js';
import RunJournal from './RunJournal.js';
import RunHandler from './RunHandler.js';

export { default as Later } from './Later.js';
export { default as LaterRepository } from './LaterRepository.js';
export { default as Run } from './Run.js';
export { default as RunRepository } from './RunRepository.js';
export { default as RunJournal } from './RunJournal.js';
export { default as RunHandler } from './RunHandler.js';

const SWEEP_MS = 10_000;

export interface WorkflowOptions {
  /** Milliseconds between sweeps. `0` never sweeps — a test drives `sweep()` itself. */
  sweepMs?: number;
}

/**
 * Finishes the releases a stopped process left, and makes a call kept for later at its hour.
 * Ex: `platform: [workflow()]`.
 */
export function workflow({ sweepMs = SWEEP_MS }: WorkflowOptions = {}): Extension {
  let beat: Beat | undefined;

  return {
    name: 'workflow',
    fronds: [
      frond('workflow', {
        entities: [Run, Later],
        providers: [
          { ctor: RunRepository, deps: ['Storage<Run>'] },
          { ctor: LaterRepository, deps: ['Storage<Later>'] },
          { ctor: RunJournal, deps: ['RunRepository', 'LaterRepository'], name: JOURNAL },
        ],
        handlers: [
          {
            ctor: RunHandler,
            deps: ['RunRepository', 'Releasing'],
            operations: { sweep: { binding: [] } },
          },
        ],
        operationsOverrides: { 'run.sweep': { kind: 'command', binding: [] } },
      }),
    ],
    up: (app) => {
      if (sweepMs <= 0) return;
      beat = new Beat(app);
      beat.start(sweepMs);
    },
    down: () => beat?.stop(),
  };
}
