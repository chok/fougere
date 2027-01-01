import { Boundary, Field, Schema, Shapes, type SchemaView } from '@fougere/schema';
import type { BindingPlan } from '../wire/binding.js';
import type { EntityLookup } from './EntityLookup.js';

export type ParamSource = Extract<BindingPlan[number]['source'], { kind: 'param' }>;

/**
 * What an operation takes outside its body, as one schema with no name.
 * Ex: `search(id: Primary<Post>, page: number)` → `id`, as `Post` declares it, and `page`.
 */
export class ParametersSchema {
  private static readonly byPlan = new WeakMap<BindingPlan, SchemaView>();

  /** Built once per plan. */
  static for(plan: BindingPlan, entities?: EntityLookup): SchemaView {
    const known = ParametersSchema.byPlan.get(plan);
    if (known) return known;

    const schema: SchemaView = Schema.fromFields({
      fields: Object.fromEntries(
        plan.flatMap(({ source, optional }) =>
          source.kind === 'param'
            ? [[source.name, ParametersSchema.field(source, optional, entities)] as const]
            : [],
        ),
      ),
    });
    ParametersSchema.byPlan.set(plan, schema);

    return schema;
  }

  /** The field a parameter borrows, required as the method says: who fills it in a row has no say in a call. */
  private static field(
    source: ParamSource,
    optional: boolean,
    entities?: EntityLookup,
  ): Field {
    const borrowed =
      source.field && entities?.(source.field.entity)?.getFields()[source.field.name];
    const shape = borrowed?.shape ?? source.shape ?? { type: 'string' };
    const boundary =
      borrowed && new Boundary(borrowed).in !== 'closed' ? borrowed.boundary : undefined;

    return new Field(
      {
        shape: Shapes.isNullable(source.shape) ? Shapes.nullable(shape) : shape,
        ...(boundary ? { boundary } : {}),
        ...(optional ? { lifecycle: { create: 'optional' } } : {}),
      },
      source.name,
    );
  }
}
