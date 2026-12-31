import { Field, type Described } from '../../field/Field.js';
import { Generators, type GeneratorRef } from '../../axis/lifecycle/Generators.js';
import { optionsOf } from '../../lib/optionsOf.js';

interface PrimaryOptions extends Described {
  generate?: GeneratorRef | [name: string, fn: () => string];
}

export function primary(opts?: PrimaryOptions): Field<string, 'primary' | 'filled' | 'immutable'>;
export function primary<T, Marks extends string>(field: Field<T, Marks>): Field<T, Marks | 'primary' | 'immutable'>;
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

  const { generate = 'uuidv7', ...described } = optionsOf(fieldOrOptions);
  const field = new Field<string>({
    shape: { type: 'string' },
    role: { primary: true },
    lifecycle: { create: { generate: Array.isArray(generate) ? generate[0] : generate }, update: 'forbidden' },
  }).setShared(described);
  if (Array.isArray(generate)) Generators.register(...generate);

  return field;
}
