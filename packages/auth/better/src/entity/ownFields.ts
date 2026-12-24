import type { DBFieldAttribute } from 'better-auth/db';
import { Role, Shapes, type SchemaView } from '@fougere/schema';
import { AuthUser } from './AuthUser.js';

const TYPES: Readonly<Record<string, DBFieldAttribute['type']>> = { number: 'number', integer: 'number', boolean: 'boolean', date: 'date', object: 'json', array: 'json' };

/** What a project adds to the user, as better-auth reads it back with the session; whoever signs up may send none of it, a role for one. */
export function ownFields(user: SchemaView): Record<string, DBFieldAttribute> {
  return Object.fromEntries(Object.entries(user.getFields())
    .filter(([name, field]) => !Object.hasOwn(AuthUser.getFields(), name) && !Role.of(field).isCollection())
    .map(([name, field]) => [name, { type: TYPES[Shapes.typeOf(field.shape) ?? ''] ?? 'string', required: false, input: false }]));
}
