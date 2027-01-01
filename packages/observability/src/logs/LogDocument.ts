import { LineData, type LogRecord } from '@fougere/core';
import type { CapturedLog } from './CapturedLog.js';
import { Otlp } from '../otlp/Otlp.js';
import type { Resource } from '../otlp/Resource.js';

/** Lines as OTLP writes logs. */
export class LogDocument {
  /** The number OTLP orders each level by. */
  private static readonly SEVERITY: Readonly<Record<LogRecord['level'], number>> = {
    debug: 5,
    info: 9,
    warn: 13,
    error: 17,
  };

  static fromLines(resource: Resource, lines: readonly CapturedLog[]): object {
    return Otlp.document('Logs', resource, { logRecords: lines.map(LogDocument.record) });
  }

  private static record(
    this: void,
    { at, level, message, args, name, during, traceId, spanId }: CapturedLog,
  ): object {
    const time = Otlp.nanoseconds(at);
    const thrown = args.find(LineData.isError);

    return {
      timeUnixNano: time,
      observedTimeUnixNano: time,
      severityNumber: LogDocument.SEVERITY[level],
      severityText: level.toUpperCase(),
      body: { stringValue: [message, ...args.map(LineData.text)].join(' ') },
      attributes: [
        ...Otlp.attributes({
          'logger.name': name,
          'fougere.during': during ?? undefined,
        }),
        ...(thrown ? Otlp.exception(thrown) : []),
      ],
      ...(traceId && { traceId }),
      ...(spanId && { spanId }),
    };
  }
}
