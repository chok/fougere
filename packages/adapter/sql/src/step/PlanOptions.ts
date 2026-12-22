import type { DialectName } from '../dialect/DialectName.js';
import type { ColumnTypes } from '../diff/ColumnTypes.js';

export interface PlanOptions {
  /** Entity key → table name. Same resolver `desiredTables` takes. */
  tableName?: (name: string) => string;
  /** What the database actually holds, from `actualTypes`. */
  actual?: ColumnTypes;
  dialect?: DialectName;
}
