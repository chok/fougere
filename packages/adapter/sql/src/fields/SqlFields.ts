import { Format, JsonSchemaValidator, type JsonSchema } from '@fougere/schema';
import { DIALECTS } from '../dialect/DialectName.js';
import type { SqlField } from './SqlField.js';

/** What sql holds, addressed by field — the shape every augmentation of the registry takes. */
export type SqlFields<K extends string> = Readonly<Partial<Record<K, SqlField>>>;

const ENTRY_FORMAT = Format.object('https://fougere.dev/schema/adapter/sql')
  .key(
    'columnType',
    DIALECTS.reduce((held, engine) => held.key(engine, Format.text), Format.object()).closed(),
  )
  .closed();

/** Judges what an entity states under `adapters.sql`: the format this adapter ships, keyed by field. */
export const sqlEntries = JsonSchemaValidator.for({
  type: 'object',
  additionalProperties: ENTRY_FORMAT.schema as JsonSchema,
});

declare module '@fougere/schema' {
  interface FougereEntityAdapters<K extends string> {
    sql?: SqlFields<K>;
  }
}
