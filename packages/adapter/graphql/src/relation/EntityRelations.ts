import { Role, Shapes, type Field } from '@fougere/schema';
import type { EntityType } from './EntityType.js';
import { RowsByKey } from './RowsByKey.js';

type FieldDefinition = (t: any) => any;
type Row = Record<string, unknown>;

/** The fields that follow the relations of an entity, to what a `ref()` names and to what names it. */
export class EntityRelations {
  /** `targetOf` finds the type of an entity a field names, first in the frond of this one. */
  constructor(
    private readonly entity: EntityType,
    private readonly targetOf: (target: unknown) => EntityType | undefined,
  ) {}

  get fields(): Record<string, FieldDefinition> {
    return Object.fromEntries(
      Object.entries(this.entity.fields).flatMap(([name, field]) => {
        const role = new Role(field);
        const target = role.relation?.to() && this.targetOf(role.relation?.to());
        if (!target?.facade) return [];
        if (role.relation?.kind === 'one') return this.reference(name, field, target);

        return role.relation?.kind === 'many' ? this.collection(name, target) : [];
      }),
    );
  }

  /** `authorId` gives `author`, unless the entity or its presenter has a field of that name. */
  private reference(
    fieldName: string,
    field: Field,
    target: EntityType,
  ): [string, FieldDefinition][] {
    const name = fieldName.replace(/(_id|Id|ID)$/, '');
    if (
      !name ||
      name === fieldName ||
      name in this.entity.fields ||
      this.entity.presentedFields.has(name)
    )
      return [];

    return [
      [
        name,
        (t) =>
          t.field({
            type: target.type,
            nullable: Shapes.isNullable(field.shape),
            resolve: async (row: Row, _values: unknown, context: unknown) => {
              const key = row[fieldName];
              if (key === null || key === undefined) return null;
              if (!target.lists())
                return target.facade!.findById!({
                  params: { id: key },
                  query: {},
                  input: undefined,
                  state: RowsByKey.stateIn(context),
                });

              return (
                (await target.rowsBy(target.primary).get(String(key), context))[0] ?? null
              );
            },
          }),
      ],
    ];
  }

  private collection(name: string, target: EntityType): [string, FieldDefinition][] {
    const reference = Object.entries(target.fields).find(
      ([, field]) =>
        new Role(field).relation?.kind === 'one' &&
        this.targetOf(new Role(field).relation?.to()) === this.entity,
    )?.[0];
    if (!reference || !target.lists()) return [];

    return [
      [
        name,
        (t) =>
          t.field({
            type: [target.type],
            resolve: async (row: Row, _values: unknown, context: unknown) => {
              const key = row[this.entity.primary];

              return key === null || key === undefined
                ? []
                : target.rowsBy(reference).get(String(key), context);
            },
          }),
      ],
    ];
  }
}
