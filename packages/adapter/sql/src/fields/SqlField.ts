import type { DialectName } from '../dialect/DialectName.js';

export interface SqlField {
  /** The column type to emit, per engine. An engine absent here keeps the shape's own. */
  readonly columnType?: Readonly<Partial<Record<DialectName, string>>>;
}
