import type { ColumnValues } from '../dialect/ColumnDefinition.js';

export interface ColumnReference {
  table: string;
  column: string;
  /** What that column holds: the two are of one type, or an engine refuses the pair. */
  key?: ColumnValues;
  onDelete?: 'cascade' | 'restrict' | 'set null';
}
