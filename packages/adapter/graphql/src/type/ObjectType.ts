import { Boundary, Card, Role, Shapes, type Field, type Shape } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import { PresentedField } from './PresentedField.js';
import { ShapeTypes } from './ShapeTypes.js';
import type { TypeConfig } from './TypeConfig.js';

/** The GraphQL type a schema is read as: its own fields, the relations given, then what its presenter computes. */
export class ObjectType {
  private readonly types: ShapeTypes;

  constructor(private readonly draft: SchemaDraft, private readonly config: TypeConfig) {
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

    return Object.fromEntries(Object.entries(entity.getFields())
      .filter(([name, field]) => !exclude.includes(name) && !(name in relations)
        && !Role.of(field).isCollection() && !Boundary.of(field).writeOnly())
      .map(([name, field]) => [name, this.ownField(t, name, field)]));
  }

  private ownField(t: any, name: string, { shape }: Field): any {
    const type = this.types.ofField(shape, name, this.config.name, this.config.name);
    const { nullable } = Shapes.of(shape);
    const absent = Array.isArray(type) && !nullable ? [] : null;

    return t.field({
      type,
      nullable: nullable || ObjectType.isPlain(shape),
      resolve: (parent: any) => ShapeTypes.write(shape, type, parent[name]) ?? absent,
    });
  }

  /** A text, a number, a boolean or a choice, which is published as nullable even where the entity requires it. */
  private static isPlain(shape: Shape): boolean {
    const type = Shapes.typeOf(shape);

    return type !== 'date' && type !== 'object' && type !== 'array';
  }

  private relations(t: any): Record<string, any> {
    return Object.fromEntries(Object.entries(this.config.relations ?? {}).map(([name, { type, list, resolve }]) =>
      [name, t.field({ type: list ? [type] : type, resolve })]));
  }

  private presentedFields(t: any): Record<string, any> {
    const { presenter, presenterFieldMeta = [], presenterViews = {}, viewType } = this.config;
    if (!presenter) return {};

    const names = this.config.presenterFields ?? Object.getOwnPropertyNames(Object.getPrototypeOf(presenter));

    return Object.fromEntries(names
      .filter((name) => name !== 'constructor' && typeof presenter[name] === 'function')
      .map((name) => [name, new PresentedField(name, presenterFieldMeta.find((meta) => meta.name === name), presenterViews[name]).define(t, viewType)]));
  }
}
