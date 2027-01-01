import type { Kysely } from 'kysely';
import type { Columns } from './Columns.js';

declare module '@fougere/core' {
  interface FougereClient<Rows> extends Pick<
    Kysely<{ [Name in keyof Rows]: Columns<Rows[Name]> }>,
    'selectFrom'
  > {}
}
