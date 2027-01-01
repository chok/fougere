import type { Fields } from './field/Fields.js';
import type { FieldGroups } from './field/FieldGroups.js';
import type { EntityDeclarations } from './entity/EntityDeclarations.js';

export type ConstraintKind = (typeof SchemaConstraints.kinds)[number];

export class SchemaConstraints<TFields extends Fields = Fields> {
  static readonly kinds = ['unique', 'index'] as const;

  static readonly none = new SchemaConstraints({});

  readonly unique: FieldGroups<TFields>;
  readonly index: FieldGroups<TFields>;

  constructor({ unique, index }: Pick<EntityDeclarations<TFields>, ConstraintKind>) {
    this.unique = SchemaConstraints.withoutDuplicates(unique);
    this.index = SchemaConstraints.withoutDuplicates(index);
  }

  rename(newName: (field: string) => string | undefined): SchemaConstraints {
    return new SchemaConstraints({
      unique: SchemaConstraints.renameGroups(this.unique, newName),
      index: SchemaConstraints.renameGroups(this.index, newName),
    });
  }

  private static withoutDuplicates<TFields extends Fields>(
    groups: FieldGroups<TFields> = [],
  ): FieldGroups<TFields> {
    return [...new Map(groups.map((group) => [JSON.stringify(group), group])).values()];
  }

  private static renameGroups(
    groups: FieldGroups<Fields>,
    newName: (field: string) => string | undefined,
  ): string[][] {
    return groups
      .map((group) => group.map(newName))
      .filter((group): group is string[] => group.every((field) => field !== undefined));
  }
}
