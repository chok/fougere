import {
  frond,
  LogLine,
  type Extension,
  type FrondDescriptor,
  type Logger,
} from '@fougere/core';
import { callLines } from './CallLines.js';
import FileHandler from './FileHandler.js';
import { LogFile } from './LogFile.js';

export { callLines } from './CallLines.js';
export { default as FileHandler } from './FileHandler.js';
export { LogFile } from './LogFile.js';

/** Lines to a file, one JSON object each; two files are two fronds. */
export function logFrond(path: string): FrondDescriptor {
  const file = new LogFile(path);
  const name = `log_${file.word}`;
  const handler = class extends FileHandler {
    constructor() {
      super(file);
    }
  };
  Object.defineProperty(handler, 'name', { value: name });

  return frond(name, {
    entities: [LogLine],
    handlers: [
      {
        ctor: handler,
        deps: [],
        operations: {
          record: {
            input: LogLine,
            binding: [
              {
                name: 'line',
                optional: false,
                source: { kind: 'event', eventName: 'logLine' },
              },
            ],
          },
        },
      },
    ],
  });
}

/**
 * The two lines every call writes, through the process's logger.
 * Ex: `platform: [log()]`.
 */
export function log(): Extension {
  return {
    name: 'log',
    up: (app) => app.use(callLines(app.container.resolve<Logger>('Logger'))),
  };
}

/**
 * A file every line of the process goes to, one JSON object each — the call lines among them when `log()` is carried too.
 * Ex: `platform: [log(), file('./lines.jsonl')]`.
 */
export function file(path: string): Extension {
  return { name: `file ${path}`, fronds: [logFrond(path)] };
}
