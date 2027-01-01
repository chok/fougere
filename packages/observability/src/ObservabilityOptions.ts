import type { SpanSink } from './trace/FinishedSpan.js';
import type { TracingOptions } from './trace/TracingOptions.js';

/** What the operator of an app decides; where it is sent is the environment's to say. */
export interface ObservabilityOptions extends Pick<
  TracingOptions,
  'spanPerStatement' | 'sample'
> {
  /** The variables that name the collector, for a runtime that hands a process none. Default: `process.env`. */
  environment?: Readonly<Record<string, string | undefined>>;
  /** One more taker for this app's spans, released with the app. */
  onSpan?: SpanSink;
  /** Bucket bounds in seconds for the duration histograms. */
  bounds?: readonly number[];
}
