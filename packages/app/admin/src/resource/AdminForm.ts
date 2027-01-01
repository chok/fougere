import { EntityForm, type FormField } from '@fougere/app/client';
import { Boundary, Shapes, type Entity } from '@fougere/schema';
import type { ResourceSettings } from './ResourceSettings.js';

/** The fields an operation asks for, and the body their values make. */
export class AdminForm {
  /** From this length a text is written on several lines. */
  private static readonly LONG_TEXT = 200;

  readonly fields: readonly FormField[];

  constructor(
    private readonly entity: Entity,
    key: string,
    settings: ResourceSettings = {},
  ) {
    this.fields = new EntityForm(entity, key).fields
      .filter(({ name }) => !settings.fields?.[name]?.hidden)
      .map((field) => ({
        ...field,
        label:
          settings.fields?.[field.name]?.label ??
          (field.reference ? field.label.replace(/ id$/, '') : field.label),
      }));
  }

  isLong({ attrs }: FormField): boolean {
    return (attrs?.maxLength ?? 0) >= AdminForm.LONG_TEXT;
  }

  /** Whether its value never comes back, so a row being edited shows it empty. */
  isConcealed({ name }: FormField): boolean {
    const field = this.entity.getFields()[name];

    return field !== undefined && new Boundary(field).out === 'closed';
  }

  /** Each value read as its field is, a list one by one. One left empty is not sent; one emptied by `isEdited` is, so the app refuses it where it must be filled. */
  payload(
    values: Record<string, unknown>,
    { isEdited = false } = {},
  ): Record<string, unknown> {
    const fields = this.entity.getFields();

    return Object.fromEntries(
      Object.entries(values).flatMap(([name, value]) => {
        const shape = fields[name]?.shape;
        if (value !== undefined && value !== '' && value !== null)
          return [[name, Shapes.fromQuery(shape, EntityForm.read(shape, value))]];

        return isEdited || Shapes.isNullable(shape) ? [[name, null]] : [];
      }),
    );
  }
}
