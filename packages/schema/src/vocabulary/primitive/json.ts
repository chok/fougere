import { Field, type Default, type DefaultOptions, type Described, type Shared } from '../../field/Field.js';
import type { Entity } from '../../entity/Entity.js';
import { EmbeddedShape } from '../../field/EmbeddedShape.js';
import { SchemaError } from '../../SchemaError.js';

export function json<E extends Entity>(of: E, opts: Described & DefaultOptions<InstanceType<E>>): Field<InstanceType<E>> & Default;
export function json<E extends Entity>(of: E, opts?: Shared<InstanceType<E>>): Field<InstanceType<E>>;
export function json<T = unknown>(opts: Described & DefaultOptions<T>): Field<T> & Default;
export function json<T = unknown>(opts?: Shared<T>): Field<T>;

/**
 * An object: any, or one with the fields of an entity.
 * Ex: `json(Address)`.
 */
export function json(
  of?: Entity | Shared<unknown>,
  opts?: Shared<unknown>,
): Field<any> {
  const [schema, options] = typeof of === 'function' ? [of, opts] : [undefined, of];
  if (schema && typeof schema.getFields !== 'function')
    throw new SchemaError(
      'json() takes an entity, such as json(Address) — got a function that is not one',
    );

  return Field.create(options, (shared) => ({ shape: schema ? EmbeddedShape.fromSchema(schema) : { type: 'object' }, shared }));
}
