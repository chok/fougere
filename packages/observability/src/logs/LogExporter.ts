import { LogThreshold, type LogSink } from '@fougere/core';
import type { Collector } from '../export/Collector.js';
import { Exporter } from '../export/Exporter.js';
import type { Resource } from '../otlp/Resource.js';
import { Step } from '../trace/Step.js';
import type { CapturedLog } from './CapturedLog.js';
import { LogDocument } from './LogDocument.js';

/** Sends each line with the trace of the operation it was written inside. */
export class LogExporter extends Exporter<CapturedLog> {
  constructor(collector: Collector, resource: Resource) {
    super(async (lines) => {
      if (lines.length > 0)
        await collector.send('logs', () => LogDocument.fromLines(resource, lines));
    });
  }

  /** A `debug` line leaves only from a process started to write them. */
  readonly sink: LogSink = (line) => {
    if (line.level === 'debug' && LogThreshold.level !== 'debug') return;
    const step = Step.current;
    this.add({ ...line, traceId: step?.traceId, spanId: step?.spanId });
  };
}
