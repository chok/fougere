import type { Fields } from './field/Fields.js';
import type { FieldGroups } from './field/FieldGroups.js';
import type { EntityDeclarations } from './entity/EntityDeclarations.js';

/** What a schema states beyond a single field: groups of field names. */
export type ConstraintKind = (typeof SchemaConstraints.kinds)[number];

export class SchemaConstraints<TFields extends Fields = Fields> {
  static readonly kinds = ['unique', 'index'] as const;

  private constructor(
    readonly unique: FieldGroups<TFields>,
    readonly index: FieldGroups<TFields>,
  ) {}

  static readonly none = new SchemaConstraints([], []);

  /**
   * The groups, without duplicates.
   * Ex: `['a','b']` and `['b','a']` are two groups.
   */
  static of<TFields extends Fields>(
    groups: Pick<EntityDeclarations<TFields>, ConstraintKind>,
  ): SchemaConstraints<TFields> {
    return new SchemaConstraints(
      SchemaConstraints.withoutDuplicates(groups.unique),
      SchemaConstraints.withoutDuplicates(groups.index),
    );
  }

  /** One member gone and the group is gone: it named a pair that no longer exists. */
  rename(newName: (field: string) => string | undefined): SchemaConstraints {
    return SchemaConstraints.of({
      unique: SchemaConstraints.renameGroups(this.unique, newName),
      index: SchemaConstraints.renameGroups(this.index, newName),
    });
  }

  private static withoutDuplicates<TFields extends Fields>(groups: FieldGroups<TFields> = []): FieldGroups<TFields> {
    return [...new Map(groups.map((group) => [JSON.stringify(group), group])).values()];
  }

  private static renameGroups(groups: FieldGroups<Fields>, newName: (field: string) => string | undefined): string[][] {
    return groups.map((group) => group.map(newName)).filter((group): group is string[] => group.every((field) => field !== undefined));
  }
}
