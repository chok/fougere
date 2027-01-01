import {
  Field,
  type Default,
  type DefaultOptions,
  type Described,
  type FieldOptions,
} from '../../field/Field.js';
import type { Entity } from '../../entity/Entity.js';
import { EmbeddedShape } from '../../field/EmbeddedShape.js';
import { SchemaError } from '../../SchemaError.js';

export function json<E extends Entity>(
  of: E,
  opts: Described & DefaultOptions<InstanceType<E>>,
): Field<InstanceType<E>> & Default;
export function json<E extends Entity>(
  of: E,
  opts?: FieldOptions<InstanceType<E>>,
): Field<InstanceType<E>>;
export function json<T = unknown>(
  opts: Described & DefaultOptions<T>,
): Field<T> & Default;
export function json<T = unknown>(opts?: FieldOptions<T>): Field<T>;

/**
 * An object: any, or one with the fields of an entity.
 * Ex: `json(Address)`.
 */
export function json(
  of?: Entity | FieldOptions<unknown>,
  opts?: FieldOptions<unknown>,
): Field<any> {
  const [schema, given] = typeof of === 'function' ? [of, opts] : [undefined, of];
  if (schema && typeof schema.getFields !== 'function')
    throw new SchemaError(
      'json() takes an entity, such as json(Address) — got a function that is not one',
    );

  return Field.create(given, (options) => ({
    shape: schema ? EmbeddedShape.fromSchema(schema) : { type: 'object' },
    options,
  }));
}
