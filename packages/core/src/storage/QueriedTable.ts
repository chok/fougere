import type { SchemaView } from '@fougere/schema';

/** An entity a query reads, with the name its source knows it by. */
export interface QueriedTable {
  name: string;
  schema: SchemaView;
}
