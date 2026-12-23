import type { SchemaView } from '@fougere/schema';
import type { OperationMeta } from './OperationMeta.js';

export interface OperationsConfig {
  /** The handler address in PascalCase used to name root fields. */
  name: string;
  /**
   * The frond-qualified address used to name inputs and lists, defaulting to `name`.
   * Ex: `ShopCatalog`.
   */
  typeName?: string;
  /** GraphQL entity type ref (from registerType). */
  type: any;
  /** Handler facade — each op receives InvocationContext. */
  facade: Record<string, Function>;
  /** Operations metadata from scanner (signature + resolved schemas). */
  operations: Map<string, OperationMeta>;
  /**
   * Who is registering, named when two ops claim one root field.
   * Ex: `catalog/ChapterHandler`.
   */
  origin?: string;
  /** The GraphQL type that owns an input view's enums, if the view comes from an entity. */
  inputOwner?: (view: SchemaView) => string | undefined;
  /** The GraphQL type for a schema an operation declares as its return. */
  viewType?: (view: SchemaView, opName: string) => any;
}
