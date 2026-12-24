/** What every signal leaves with, whatever it carries. */
export interface ExportOptions {
  /** Which service it belongs to — what a dashboard groups by. */
  service: string;
  /** Where the collector takes it. Default: the OTLP/HTTP convention on localhost. */
  url?: string;
  /** How often a batch leaves. Default: every second. */
  flushMs?: number;
  /** Told when a batch could not be sent. Default: silence — a trace must never break a call. */
  onError?: (error: unknown) => void;
}
