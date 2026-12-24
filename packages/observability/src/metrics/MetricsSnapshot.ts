import type { Edge, FrondPlacement } from '@fougere/core';
import type { OperationSeries } from './OperationSeries.js';

export interface MetricsSnapshot {
  /** When this process started counting — cumulative metrics are read against it. */
  since: number;
  series: readonly OperationSeries[];
  /** How many operations are running now. */
  active: number;
  /** The shape of the system as this process discovered it — declared nowhere. */
  topology: FrondPlacement[];
  /** Who calls whom, as observed here. Bounded by fronds², so it is a safe dimension. */
  edges: Edge[];
}
