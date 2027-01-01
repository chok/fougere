import { PresentedFields } from '@fougere/core';
import { upperFirst, type SchemaView } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import { EntityRelations } from '../relation/EntityRelations.js';
import { EntityType } from '../relation/EntityType.js';
import { ObjectType } from '../type/ObjectType.js';
import type { TypeConfig } from '../type/TypeConfig.js';
import type { AppLike, FrondLike } from './AppLike.js';
import { FrondTypeNames } from './FrondTypeNames.js';

/** An entity as one frond declares it, two fronds declaring one name being two. */
interface EntityDeclaration {
  entity: FrondLike['entities'][number];
  frond: FrondLike;
  name: string;
}

/** The types of the entities an app serves, each built once, when an operation first answers it. */
export class EntityTypes {
  private readonly declarations: EntityDeclaration[];
  private readonly types = new Map<EntityDeclaration, EntityType>();

  constructor(
    private readonly draft: SchemaDraft,
    private readonly app: AppLike,
  ) {
    this.declarations = app.fronds.flatMap((frond) =>
      frond.entities.map((entity) => ({
        entity,
        frond,
        name: new FrondTypeNames(frond.name).nameFor(entity.name),
      })),
    );
  }

  /** The entity a schema is, when it is one. */
  find(view: SchemaView): EntityType | undefined {
    const declaration = this.declarationOf(view);

    return declaration && this.build(declaration);
  }

  /** The type of any schema an operation answers, called `name` when it is no entity. */
  typeOf(view: SchemaView, name: string): any {
    return this.find(view)?.type ?? this.viewType(view, name);
  }

  /** The type whose choices an input shares: that of the entity it is, or is cut from. */
  ownerOf(view: SchemaView): string | undefined {
    return (this.declarationOf(view) ?? this.declarationOf(view.derivation?.source))
      ?.name;
  }

  /** Links the types built, once every operation has said which are. */
  relate(): void {
    for (const entity of this.types.values()) {
      this.draft.addFields(
        entity.type,
        new EntityRelations(entity, (target) => this.targetOf(target, entity.frond))
          .fields,
      );
    }
  }

  private declarationOf(view: unknown): EntityDeclaration | undefined {
    return this.declarations.find(({ entity }) => entity.entityClass === view);
  }

  /** A card names its target and holds no class: it is looked for in its own frond, then anywhere. */
  private targetOf(target: unknown, frond: string): EntityType | undefined {
    const declaration = this.declarationOf(target);
    if (declaration) return this.types.get(declaration);

    const name = String(
      (target as { name?: string } | undefined)?.name ?? '',
    ).toLowerCase();
    const sameName = [...this.types].filter(
      ([{ entity }]) => entity.name.toLowerCase() === name,
    );

    return (sameName.find(([one]) => one.frond.name === frond) ?? sameName[0])?.[1];
  }

  private build(declaration: EntityDeclaration): EntityType {
    const known = this.types.get(declaration);
    if (known) return known;

    const { entity, frond, name } = declaration;
    const presenter = this.presenterOf(declaration);
    const type = new ObjectType(this.draft, {
      name,
      entity: entity.entityClass,
      ...presenter,
      viewType: (view, fieldName) => this.typeOf(view, `${name}${upperFirst(fieldName)}`),
    }).register();
    const entityType = new EntityType(
      type,
      entity.entityClass.getFields(),
      frond.name,
      new Set(presenter.presenterFields?.map((field) => field.name)),
    );
    this.types.set(declaration, entityType);

    return entityType;
  }

  private presenterOf({ entity, frond }: EntityDeclaration): Partial<TypeConfig> {
    const presenter = frond.presenters?.find(
      ({ entityName }) => entityName.toLowerCase() === entity.name.toLowerCase(),
    );
    if (!presenter) return {};

    return {
      presenter: this.app.presenterFor(entity.name) as TypeConfig['presenter'],
      presenterFields: new PresentedFields(frond, presenter).all,
    };
  }

  private viewType(view: SchemaView, name: string): any {
    return this.draft.shared(view, () =>
      new ObjectType(this.draft, { name, entity: view }).register(),
    );
  }
}
