import type { Entity, SchemaView } from '@fougere/schema';
import type { PresenterInstance } from './PresenterInstance.js';
import type { RelationConfig } from './RelationConfig.js';

export interface TypeConfig {
  /** The GraphQL type name. */
  name: string;
  /** The schema whose fields become the type — a live class, or a card that travelled. */
  entity: SchemaView;
  /** The fields left out of the type. */
  exclude?: string[];
  /** The relations, resolved by hand. */
  relations?: Record<string, RelationConfig>;
  /** Presenter instance — adds computed fields as resolveFields on this type. */
  presenter?: PresenterInstance;
  /** Presenter field names (methods to expose). If absent, all methods are exposed. */
  presenterFields?: string[];
  /** Per-field type metadata from source parsing. */
  presenterFieldMeta?: { name: string; returnType?: string; list?: boolean; nullable?: boolean }[];
  /** The view a computed field emits, when the presenter declared one. */
  presenterViews?: Record<string, Entity | [Entity]>;
  /** Builds (or reuses) the GraphQL object type for a declared view. */
  viewType?: (view: Entity, fieldName: string) => any;
}
