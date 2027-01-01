import type { ShapeType } from '@fougere/schema';
import type { DialectName } from './DialectName.js';

/** What a column says of the values it holds. */
export interface ColumnValues {
  type?: ShapeType;
  /** They are UUIDs, 16 bytes in an engine with that type. */
  uuid?: boolean;
  bounds?: { maxLength?: number };
  /** The type the entity states for some of the engines. */
  configuration?: {
    readonly columnType?: Readonly<Partial<Record<DialectName, string>>>;
  };
}

/** A column as an engine writes it in a statement. */
export interface ColumnDefinition extends ColumnValues {
  name: string;
  nullable: boolean;
  /** The value the engine writes when a row states none. */
  default?: unknown;
}
