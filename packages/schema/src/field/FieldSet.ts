import { Role } from '../axis/role/Role.js';
import type { FieldGroups } from './FieldGroups.js';
import { Field } from './Field.js';
import type { FieldName } from './FieldName.js';
import type { Fields } from './Fields.js';
import { SchemaError } from '../SchemaError.js';
import { SchemaConstraints, type ConstraintKind } from '../SchemaConstraints.js';

/**
 * The fields of an entity, taken together.
 * Ex: `FieldSet.of(Post.getFields()).primary`.
 */
export class FieldSet<TFields extends Fields = Fields> {
  private constructor(private readonly fields: TFields) {}

  static of<TFields extends Fields>(fields: TFields): FieldSet<TFields> {
    return new FieldSet(fields);
  }

  static judged(declaration: Fields): Fields {
    return Object.fromEntries(Object.entries(declaration).map(([key, field]) => [key, field instanceof Field ? field : new Field(field, key)]));
  }

  static split<TFields extends Fields>(
    declaration: TFields,
    groups: Partial<Record<ConstraintKind, FieldGroups<TFields>>> = {},
  ): { fields: TFields } & Record<ConstraintKind, FieldGroups<TFields>> {
    const fields: Fields = { ...declaration };

    const composite: Record<ConstraintKind, FieldName<TFields>[][]> = { unique: [], index: [] };

    for (const kind of SchemaConstraints.kinds) {
      for (const group of groups[kind] ?? []) {
        const missing = group.filter((key) => !Object.hasOwn(fields, key));
        if (missing.length)
          throw new SchemaError(
            `${kind}: [${group.join(', ')}] names ` +
              `${missing.map((key) => `'${key}'`).join(', ')}, which the entity does not declare.`,
          );

        if (group.length === 1) {
          const key = group[0]!;
          const single = fields[key]!;
          fields[key] = single.with({ role: { ...single.role, [kind]: true } });
          continue;
        }
        composite[kind].push([...group]);
      }
    }

    return { fields: fields as TFields, unique: composite.unique, index: composite.index };
  }

  get primary(): FieldName<TFields> | undefined {
    this.refuseSecondPrimary();

    return this.primaries[0];
  }

  refuseSecondPrimary(): void {
    const { primaries } = this;
    if (primaries.length < 2) return;

    throw new SchemaError(
      `${primaries.map((name) => `'${name}'`).join(' and ')} are ${primaries.length === 2 ? 'both' : 'all'} primary(). An entity has one primary field: `
      + `keep one, and for a pair that must not repeat, write unique: [[${primaries.map((name) => `'${name}'`).join(', ')}]].`,
    );
  }

  private get primaries(): FieldName<TFields>[] {
    return Object.keys(this.fields).filter((name) => Role.of(this.fields[name]!).primary) as FieldName<TFields>[];
  }
}
