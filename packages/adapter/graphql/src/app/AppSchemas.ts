import SchemaBuilder from '@pothos/core';
import { Fronds } from '@fougere/core';
import type { GraphQLSchema } from 'graphql';
import { SchemaDraft } from '../draft/SchemaDraft.js';
import type { AppLike } from './AppLike.js';
import { AppSchema } from './AppSchema.js';

type Surface = string | undefined;

/** The schemas of an app, one per surface, each built when first asked. */
export class AppSchemas {
  private static readonly byApp = new WeakMap<object, AppSchemas>();

  private readonly bySurface = new Map<Surface, GraphQLSchema>();

  private constructor(private readonly app: AppLike) {}

  static for(app: AppLike): AppSchemas {
    const schemas = AppSchemas.byApp.get(app) ?? new AppSchemas(app);
    AppSchemas.byApp.set(app, schemas);

    return schemas;
  }

  /** The surfaces the fronds this process serves declare, the default one first as `undefined`. */
  get surfaces(): Surface[] {
    const localFronds = Fronds.list(this.app.fronds as never, this.app.remotes).local();
    const declared = localFronds.flatMap((frond) =>
      frond.handlers.flatMap((handler) => frond.surfacesOf(handler)),
    );

    return [...new Set([undefined, ...declared])];
  }

  /** The schema of a surface the app declares; any other name is refused. */
  at(surface: Surface): GraphQLSchema {
    const known = this.bySurface.get(surface);
    if (known) return known;
    if (!this.surfaces.includes(surface))
      throw new Error(`No frond declares the surface '${surface}'.`);

    const schema = this.build(surface);
    this.bySurface.set(surface, schema);

    return schema;
  }

  private build(surface: Surface): GraphQLSchema {
    const builder = new SchemaBuilder({});
    const draft = SchemaDraft.for(builder);
    builder.queryType({});
    new AppSchema(draft, this.app, { surface }).register();
    if (draft.serves('command')) builder.mutationType({});
    if (!draft.serves('query'))
      builder.queryFields((fields) => ({
        _empty: fields.boolean({
          nullable: true,
          description: 'Nothing is read here: every operation is a mutation.',
          resolve: () => null,
        }),
      }));

    return builder.toSchema();
  }
}
