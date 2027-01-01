import {
  Bundle,
  Card,
  lowerFirst,
  type Change,
  type SchemaBundle,
  type SchemaView,
  type SetDiff,
} from '@fougere/schema';

/** Some entities as the code declares them today, in the form a version records. */
export class EntityShapes {
  constructor(
    private readonly entities: readonly { name: string; entityClass: SchemaView }[],
  ) {}

  bundle(): SchemaBundle {
    return Bundle.fromSchemas(
      Object.fromEntries(
        this.entities.map(({ name, entityClass }) => [name, entityClass]),
      ),
    ).descriptor;
  }

  /** What changed since an earlier description, `renamed` saying which field became which. */
  diffFrom(
    earlier: SchemaBundle,
    renamed: Record<string, Record<string, string>> = {},
  ): SetDiff {
    return Bundle.fromDescriptor(earlier).diff(Bundle.fromDescriptor(this.bundle()), {
      renamed,
    });
  }

  /**
   * What `previous:` declares, by entity, the earlier name first.
   * Ex: `{ post: { body: 'content' } }`.
   */
  renames(): Record<string, Record<string, string>> {
    return Object.fromEntries(
      this.entities.flatMap(({ name, entityClass: { previous } }) =>
        previous
          ? [
              [
                lowerFirst(name),
                Object.fromEntries(
                  Object.entries(previous).map(([field, earlier]) => [earlier, field]),
                ),
              ],
            ]
          : [],
      ),
    );
  }

  /** The renames `previous:` declares and `step` does not hold yet. */
  renamesBeyond(step: SetDiff): SetDiff {
    const entities = Object.fromEntries(
      this.entities.flatMap(({ name, entityClass }) => {
        const entity = lowerFirst(name);
        const { properties } = Card.fromSchema(entityClass).descriptor;
        const known = step.entities[entity]?.changes ?? [];
        const changes = Object.entries(
          (entityClass.previous ?? {}) as Record<string, string>,
        )
          .filter(
            ([field, earlier]) =>
              !known.some(
                (change) =>
                  change.kind === 'renamed' &&
                  change.from === earlier &&
                  change.to === field,
              ),
          )
          .map(
            ([field, earlier]): Change => ({
              kind: 'renamed',
              from: earlier,
              to: field,
              field: properties[field]!,
            }),
          );

        return changes.length > 0 ? [[entity, { changes, ambiguous: [] }]] : [];
      }),
    );

    return { entities, entitiesAdded: [], entitiesRemoved: [] };
  }
}
