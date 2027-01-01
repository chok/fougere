import type { PresenterFieldMeta } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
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
  /** The fields it computes; absent, each of its methods is one. */
  presenterFields?: readonly PresenterFieldMeta[];
  /** The GraphQL type of an entity a computed field answers. */
  viewType?: (view: SchemaView, fieldName: string) => any;
}
