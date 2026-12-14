import { Field, type Defaulted, type Shared } from '../../field/Field.js';
import type { SchemaView } from '../../SchemaView.js';
import type { Entity } from '../../entity/Entity.js';
import { Boundary } from '../../axis/boundary/Boundary.js';
import { InputValidator } from '../../validator/InputValidator.js';
import { SchemaError } from '../../SchemaError.js';
import { admits, judgeOptions } from '../../field/Word.js';

const ADMITS = admits('json', {});


export function json<T = unknown, O extends Shared<T> = never>(opts?: O): Field<T, Defaulted<O>>;
export function json<E extends Entity, O extends Shared<InstanceType<E>> = never>(
  of: E,
  opts?: O,
): Field<InstanceType<E>, Defaulted<O>>;

/** A JSON value; `json(Address)` admits the fields of `Address` and no other key. */
export function json(
  of?: Entity | Shared<unknown>,
  opts?: Shared<unknown>,
): Field<unknown> {
  const [schema, shared] = typeof of === 'function' ? [of, opts] : [undefined, of];
  judgeOptions('json', ADMITS, shared);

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
    const boundary = Boundary.of(field);
    properties[key] = { ...field.shape, ...(boundary.writeOnly() ? { writeOnly: true } : {}), ...(boundary.readOnly() ? { readOnly: true } : {}) };

    if (validator.requires(field)) required.push(key);
  }

  return new Field({
    shape: { type: 'object', properties, ...(required.length ? { required } : {}), propertyNames: { type: 'string', enum: Object.keys(fields) } },
  }).setShared(shared);
}
