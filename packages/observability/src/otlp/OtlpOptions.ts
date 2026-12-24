import type { ExportOptions } from '../export/ExportOptions.js';
import type { Metrics } from '../metrics/Metrics.js';

export interface OtlpOptions extends ExportOptions {
  /** Publish these metrics on the same beat. */
  metrics?: Pick<Metrics, 'snapshot'>;
  /** Where metrics go when it is not the same collector as traces. */
  metricsUrl?: string;
}
