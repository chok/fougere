import type { DBFieldAttribute } from 'better-auth/db';
import { Role, Shapes, type Field, type SchemaView } from '@fougere/schema';
import { AuthUser } from './AuthUser.js';

/** What a project adds to the user, as better-auth reads it back with the session; whoever signs up may send none of it, a role for one. */
export class UserFields {
  private static readonly TYPES: Readonly<Record<string, DBFieldAttribute['type']>> = {
    number: 'number',
    integer: 'number',
    boolean: 'boolean',
    date: 'date',
    object: 'json',
    array: 'json',
  };

  constructor(private readonly user: SchemaView) {}

  get additional(): Record<string, DBFieldAttribute> {
    return Object.fromEntries(
      Object.entries(this.user.getFields())
        .filter(
          ([name, field]) =>
            !Object.hasOwn(AuthUser.getFields(), name) &&
            new Role(field).relation?.kind !== 'many',
        )
        .map(([name, field]) => [
          name,
          { type: UserFields.typeOf(field), required: false, input: false },
        ]),
    );
  }

  private static typeOf({ shape }: Field): DBFieldAttribute['type'] {
    return UserFields.TYPES[Shapes.typeOf(shape) ?? ''] ?? 'string';
  }
}
