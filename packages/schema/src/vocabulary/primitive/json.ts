import { Field, type Described, type Shared } from '../../field/Field.js';
import type { Entity } from '../../entity/Entity.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { InputValidator } from '../../validator/InputValidator.js';
import { SchemaError } from '../../SchemaError.js';
import { PrimitiveOptions } from '../PrimitiveOptions.js';

const OPTIONS = new PrimitiveOptions('json');

export function json<E extends Entity>(of: E, opts: Described & { default: InstanceType<E> }): Field<InstanceType<E>, 'filled'>;
export function json<E extends Entity>(of: E, opts?: Shared<InstanceType<E>>): Field<InstanceType<E>>;
export function json<T = unknown>(opts: Described & { default: T }): Field<T, 'filled'>;
export function json<T = unknown>(opts?: Shared<T>): Field<T>;

/**
 * An object: any, or one with the fields of an entity.
 * Ex: `json(Address)`.
 */
export function json(
  of?: Entity | Shared<unknown>,
  opts?: Shared<unknown>,
): Field<any, any> {
  const [schema, shared] = typeof of === 'function' ? [of, opts] : [undefined, of];
  OPTIONS.check(shared);

  if (schema && typeof schema.getFields !== 'function')
    throw new SchemaError(
      'json() takes an entity, such as json(Address) — got a function that is not one',
    );

  if (!schema) return new Field({ shape: { type: 'object' } }).setShared(shared);

  const fields = schema.getFields();
  const validator = InputValidator.of(fields);
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const [key, field] of Object.entries(fields)) {
    const boundary = Boundary.rulesOf(field);
    properties[key] = { ...field.shape, ...(boundary.out === 'closed' ? { writeOnly: true } : {}), ...(boundary.in === 'closed' ? { readOnly: true } : {}), ...(field.boundary && Boundary.hasCodec(boundary) ? { 'x-fougere': { boundary: field.boundary } } : {}) };

    if (validator.requires(field)) required.push(key);
  }

  return new Field({
    shape: { type: 'object', properties, ...(required.length ? { required } : {}), propertyNames: { type: 'string', enum: Object.keys(fields) } },
  }).setShared(shared);
}
