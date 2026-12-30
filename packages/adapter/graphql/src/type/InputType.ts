import { Boundary, Lifecycle, Role, Shapes, type Field } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import type { InputConfig } from './InputConfig.js';
import { ShapeTypes } from './ShapeTypes.js';

/** The GraphQL input for exactly this view — or none, when the view asks for nothing. */
export class InputType {
  private readonly types: ShapeTypes;

  constructor(private readonly draft: SchemaDraft, private readonly config: InputConfig) {
    this.types = new ShapeTypes(draft, 'input');
  }

  register(): any | undefined {
    const { name, owner, schema } = this.config;
    const fields = Object.entries(schema.getFields()).filter(([, field]) => Role.of(field).relation?.kind !== 'many' && Boundary.of(field).in !== 'closed');
    if (fields.length === 0) return undefined;

    const patch = schema.getOpts().patch ?? false;

    return this.draft.inputType(name, (t) => Object.fromEntries(fields.map(([key, field]) =>
      [key, t.field({ type: this.types.ofField(field.shape, key, owner, name), required: !patch && InputType.isRequired(field) })])));
  }

  private static isRequired(field: Field): boolean {
    return !Shapes.of(field.shape).nullable && Lifecycle.of(field).create === undefined;
  }
}
