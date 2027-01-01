import type { NameOf } from '../NameOf.js';
import type { OperationOverride } from './OperationOverride.js';
import type { FougereFrondProtocols } from './FougereFrondProtocols.js';

export interface FrondConfig {
  /** Class names exposed as the frond's public contract (all surfaces). */
  expose?: (NameOf<'handler'> | NameOf<'entity'>)[];
  /** The entities this frond may read ACROSS sources, by name. */
  reads?: NameOf<'entity'>[];
  /** Per-surface entity lists. Overrides default deduction for each named surface. */
  surfaces?: Record<string, NameOf<'entity'>[]>;
  /**
   * The order this frond's wrappers stand in front of a port, outside in.
   * Ex: `ports: { Dispatcher: ['Timing', 'Audit'] }`.
   */
  ports?: Record<string, string | readonly string[]>;
  /** What the frond says to each protocol about itself — `rest: { path: '/journal' }`. */
  protocols?: FougereFrondProtocols;
  /** Per-operation overrides, keyed the way an op is named: `post.list`. */
  operations?: Record<`${string}.${string}`, OperationOverride>;
}

/** Define a frond configuration (typed identity helper). */
export function defineFrond(config: FrondConfig): FrondConfig {
  return config;
}
