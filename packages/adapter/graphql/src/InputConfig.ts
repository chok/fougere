import type { SchemaView } from '@fougere/schema';

export interface InputConfig {
  /** The GraphQL type name. */
  name: string;
  /**
   * The GraphQL type whose enums the input shares.
   * Ex: `BlogPost`, so `status` is `BlogPostStatus` on both sides.
   */
  owner: string;
  /** The view to project — derive it (`pick`/`omit`/`partial`) before handing it over. */
  schema: SchemaView;
}
