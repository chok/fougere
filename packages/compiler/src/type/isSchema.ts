import type { SchemaView } from '@fougere/schema';

/** An entity or a view of one, recognized by its form. */
export const isSchema = (value: unknown): value is SchemaView =>
  (typeof value === 'function' || (typeof value === 'object' && value !== null))
  && typeof (value as Partial<SchemaView>).getFields === 'function';
