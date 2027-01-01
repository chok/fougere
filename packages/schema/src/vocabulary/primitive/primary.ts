import { Field, type Described } from '../../field/Field.js';
import { Generators, type GeneratorRef } from '../../axis/lifecycle/Generators.js';

export interface PrimaryKey {
  role: { primary: true };
  lifecycle: { update: 'forbidden' };
}

export interface Generated {
  lifecycle: { create: { generate: string } };
}

interface PrimaryOptions extends Described {
  generate?: GeneratorRef | [name: string, fn: () => string];
}

export function primary(opts?: PrimaryOptions): Field<string> & PrimaryKey & Generated;
export function primary<F extends Field>(field: F): F & PrimaryKey;
/**
 * The key of the entity: an id made for you, or a field of your own.
 * Ex: `primary()`, or `primary(text())`.
 */
export function primary(fieldOrOptions?: Field | PrimaryOptions): Field {
  if (Field.is(fieldOrOptions)) {
    const field = fieldOrOptions;

    return field.with({
      role: { ...field.role, primary: true },
      lifecycle: { ...field.lifecycle, update: 'forbidden' },
    });
  }

  const field = Field.create(fieldOrOptions, ({ generate = 'uuidv7', ...options }) => ({
    shape: { type: 'string' },
    role: { primary: true },
    lifecycle: {
      create: { generate: Array.isArray(generate) ? generate[0] : generate },
      update: 'forbidden',
    },
    options,
  }));
  if (Array.isArray(fieldOrOptions?.generate))
    Generators.register(...fieldOrOptions.generate);

  return field;
}
