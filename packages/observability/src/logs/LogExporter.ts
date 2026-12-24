import type { LogSink } from '@fougere/core';
import { Endpoint } from '../export/Endpoint.js';
import { Exporter } from '../export/Exporter.js';
import { LogDocument } from './LogDocument.js';
import { Step } from '../trace/Step.js';
import type { CapturedLog } from './CapturedLog.js';
import type { LogsOptions } from './LogsOptions.js';

/** Sends each line with the trace of the operation it was written inside. */
export class LogExporter extends Exporter<CapturedLog> {
  private readonly minimum: number;

  constructor({ service, url = 'http://localhost:4318/v1/logs', flushMs, onError, minimum = 'debug' }: LogsOptions) {
    const collector = new Endpoint(url, onError);
    super(async (lines) => { if (lines.length > 0) await collector.post(() => LogDocument.of(service, lines)); }, flushMs);
    this.minimum = LogDocument.SEVERITY[minimum];
  }

  readonly sink: LogSink = (line) => {
    if (LogDocument.SEVERITY[line.level] < this.minimum) return;
    const step = Step.current;
    this.add({ ...line, traceId: step?.traceId, spanId: step?.spanId });
  };
}
