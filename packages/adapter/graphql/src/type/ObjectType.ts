import { Boundary, Card, Role, Shapes, type Field } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import { PresentedField } from './PresentedField.js';
import { ShapeTypes } from './ShapeTypes.js';
import type { TypeConfig } from './TypeConfig.js';

/** The GraphQL type a schema is read as: its own fields, the relations given, then what its presenter computes. */
export class ObjectType {
  private readonly types: ShapeTypes;

  constructor(
    private readonly draft: SchemaDraft,
    private readonly config: TypeConfig,
  ) {
    this.types = new ShapeTypes(draft, 'output');
  }

  register(): any {
    const { name, entity } = this.config;
    const title = Card.fromSchema(entity).descriptor.title ?? name;

    return this.draft.objectType(name, `the type of ${title}`, (t) => {
      const fields = { ...this.ownFields(t), ...this.relations(t) };

      return { ...this.presentedFields(t), ...fields };
    });
  }

  private ownFields(t: any): Record<string, any> {
    const { entity, exclude = [], relations = {} } = this.config;

    return Object.fromEntries(
      Object.entries(entity.getFields())
        .filter(
          ([name, field]) =>
            !exclude.includes(name) &&
            !(name in relations) &&
            new Role(field).relation?.kind !== 'many' &&
            new Boundary(field).out !== 'closed',
        )
        .map(([name, field]) => [name, this.ownField(t, name, field)]),
    );
  }

  private ownField(t: any, name: string, { shape }: Field): any {
    const type = this.types.ofField(shape, name, this.config.name, this.config.name);
    const nullable = Shapes.isNullable(shape) || this.isPartial();
    const absent = Array.isArray(type) && !nullable ? [] : null;

    return t.field({
      type,
      nullable,
      resolve: (parent: any) => ShapeTypes.write(shape, type, parent[name]) ?? absent,
    });
  }

  /** Any field of `Post.partial()` may be missing from what is answered. */
  private isPartial(): boolean {
    return this.config.entity.getOpts?.().patch === true;
  }

  private relations(t: any): Record<string, any> {
    return Object.fromEntries(
      Object.entries(this.config.relations ?? {}).map(
        ([name, { type, list, resolve }]) => [
          name,
          t.field({ type: list ? [type] : type, resolve }),
        ],
      ),
    );
  }

  private presentedFields(t: any): Record<string, any> {
    const { presenter, viewType } = this.config;
    if (!presenter) return {};

    const fields =
      this.config.presenterFields ??
      Object.getOwnPropertyNames(Object.getPrototypeOf(presenter)).map((name) => ({
        name,
      }));

    return Object.fromEntries(
      fields
        .filter(
          ({ name }) => name !== 'constructor' && typeof presenter[name] === 'function',
        )
        .map((field) => [field.name, new PresentedField(field).define(t, viewType)]),
    );
  }
}
