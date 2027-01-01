import type { LogEvent } from 'kysely';
import type { QueryEvent } from './QueryEvent.js';

export type QuerySink = (event: QueryEvent) => void;

/** The statements of one storage, told to every sink of this process. */
export class QueryLog {
  static readonly sinks = new Set<QuerySink>();

  private static readonly VERB = /^\s*(\w+)/;

  private static readonly SUBJECT = /\b(?:from|into|update)\s+["`[]?([\w$.]+)/i;

  constructor(private readonly storage: string) {}

  /** The `log` a Kysely is built with. */
  readonly tell = ({ query, queryDurationMillis, level }: LogEvent): void => {
    if (QueryLog.sinks.size === 0) return;

    const event: QueryEvent = {
      storage: this.storage,
      sql: query.sql,
      subject: QueryLog.SUBJECT.exec(query.sql)?.[1] ?? this.storage,
      verb: (QueryLog.VERB.exec(query.sql)?.[1] ?? 'statement').toLowerCase(),
      parameters: query.parameters.length,
      ms: Math.round(queryDurationMillis * 1000) / 1000,
      failed: level === 'error',
      at: Date.now(),
    };
    for (const sink of QueryLog.sinks) {
      try {
        sink(event);
      } catch {
        /* observational */
      }
    }
  };
}

/** Be told about every statement this process runs, and get the unsubscription back. */
export function onQuery(sink: QuerySink): () => void {
  QueryLog.sinks.add(sink);

  return () => {
    QueryLog.sinks.delete(sink);
  };
}
