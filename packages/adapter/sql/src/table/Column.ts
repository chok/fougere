import { Lifecycle, Role, Shapes, type Field, type ShapeType } from '@fougere/schema';
import type { Expression, SqlBool } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import type { SqlField } from '../fields/SqlField.js';
import { SqlName } from '../SqlName.js';
import type { Bounds } from './Bounds.js';
import { Check } from './Check.js';
import type { ColumnReference } from './ColumnReference.js';
import type { ReferenceTargets } from './ReferenceTargets.js';

/** One stored field as a column, on no engine in particular. */
export class Column {
  /** Ex: `author_id` for the field `authorId`. */
  readonly name: string;

  readonly type: ShapeType | undefined;

  readonly nullable: boolean;

  readonly primary: boolean;

  readonly unique: boolean;

  /** Reached by an index of its own, a `unique()` field having one already. */
  readonly index: boolean;

  /** The value the engine writes when a row states none. */
  readonly default: unknown;

  readonly bounds: Bounds | undefined;

  /** Its values are UUIDs, 16 bytes in an engine with that type. */
  readonly uuid: boolean;

  readonly references: ColumnReference | undefined;

  constructor(
    readonly field: string,
    definition: Field,
    targets: ReferenceTargets,
    /** What the entity states of it for SQL. */
    readonly configuration?: SqlField,
  ) {
    const role = new Role(definition);

    this.name = SqlName.column(field);
    this.type = Shapes.typeOf(definition.shape);
    this.nullable = Shapes.isNullable(definition.shape);
    this.primary = role.primary;
    this.unique = role.unique && !this.primary;
    this.index = role.index && !this.primary && !this.unique;
    const value = new Lifecycle(definition).create?.value;
    this.default =
      typeof value === 'object' && value !== null && !(value instanceof Date)
        ? JSON.stringify(value)
        : value;
    this.bounds = Check.boundsOf(Shapes.withoutNull(definition.shape));
    this.uuid = targets.holdsUuids(definition);
    this.references = targets.referenceOf(definition);
  }

  /** What the engine judges of its values, `undefined` when the shape bounds nothing. */
  check(dialect: Dialect): Expression<SqlBool> | undefined {
    return (
      this.bounds &&
      new Check(this.name, this.nullable, this.bounds, dialect).expression()
    );
  }
}
