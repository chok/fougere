import { argumentText, type LogRecord } from '@fougere/core';
import type { CapturedLog } from './CapturedLog.js';
import { Otlp } from '../otlp/Otlp.js';

/** Lines as OTLP writes logs. */
export class LogDocument {
  /** The number OTLP orders each level by. */
  static readonly SEVERITY: Readonly<Record<LogRecord['level'], number>> = { debug: 5, info: 9, warn: 13, error: 17 };

  static of(service: string, lines: readonly CapturedLog[]): object {
    return Otlp.document('Logs', service, { logRecords: lines.map(LogDocument.record) });
  }

  private static record(this: void, { at, level, message, args, name, traceId, spanId }: CapturedLog): object {
    const time = Otlp.nanoseconds(at);

    return {
      timeUnixNano: time,
      observedTimeUnixNano: time,
      severityNumber: LogDocument.SEVERITY[level],
      severityText: level.toUpperCase(),
      body: { stringValue: [message, ...args.map(argumentText)].join(' ') },
      attributes: Otlp.attributes({ 'logger.name': name }),
      ...(traceId && { traceId }),
      ...(spanId && { spanId }),
    };
  }
}
