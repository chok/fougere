import {
  lowerFirst,
  Role,
  Shapes,
  Visibility,
  type Field,
  type SchemaView,
  type ShapeType,
} from '@fougere/schema';
import { FieldLabel } from './FieldLabel.js';
import type { TableColumn } from './TableColumn.js';

const RENDER_BY_TYPE: Record<ShapeType, TableColumn['render']> = {
  number: 'number',
  integer: 'number',
  boolean: 'boolean',
  object: 'json',
  array: 'json',
  date: 'date',
  choice: 'text',
  text: 'text',
};

/** The table an entity gives: one column per field a caller may see. */
export class EntityTable {
  readonly columns: TableColumn[];

  constructor(
    entity: SchemaView,
    private readonly key: string = lowerFirst(entity.name),
  ) {
    this.columns = Object.entries(new Visibility(entity.getFields()).output)
      .filter(([, field]) => new Role(field).relation?.kind !== 'many')
      .map(([name, field]) => this.column(name, field));
  }

  private column(name: string, field: Field): TableColumn {
    const role = new Role(field);
    const type = Shapes.typeOf(field.shape);

    return {
      name,
      render: role.relation?.kind === 'one' ? 'link' : RENDER_BY_TYPE[type ?? 'text'],
      ...new FieldLabel(this.key, name),
      ...(role.relation?.to() ? { to: lowerFirst(role.relation?.to().name) } : {}),
    };
  }
}
