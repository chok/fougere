import { Role, type SchemaView } from '@fougere/schema';
import { RowCriteria } from './RowCriteria.js';
import type { Values } from './Values.js';

/** The fields of an entity no two rows may share, one or several together; its key is judged apart. */
export class UniqueGroups {
  private readonly groups: readonly (readonly string[])[];

  constructor(entity: SchemaView) {
    const fields = Object.entries(entity.getFields())
      .map(([name, field]) => ({ name, role: new Role(field) }))
      .filter(({ role }) => role.unique && !role.primary);

    this.groups = [...fields.map(({ name }) => [name]), ...entity.getUnique()];
  }

  isEmpty(): boolean {
    return this.groups.length === 0;
  }

  /** The fields this row shares with another one, nothing when a field of the group is absent. */
  sharedWith(others: readonly Values[], row: Values): readonly string[] | undefined {
    return this.groups
      .filter((group) =>
        group.every((field) => row[field] !== null && row[field] !== undefined),
      )
      .find((group) =>
        others.some((other) =>
          group.every((field) => RowCriteria.isSame(other[field], row[field])),
        ),
      );
  }
}
