import { Lifecycle } from './Lifecycle.js';
import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';

/** Fills what the declaration leaves to the storage, such as an id or a date. */
export function applyCreate(
  fields: Fields,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const values: Record<string, unknown> = { ...input };
  const instant = Date.now();

  for (const [name, field] of Object.entries(fields) as [string, Field][]) {
    if (values[name] !== undefined) continue;

    const initial = Lifecycle.of(field).initialValue(instant);

    if (initial) values[name] = initial.value;
  }

  return values;
}

/** Fills the `update: 'now'` fields of a patch. */
export function applyUpdate(
  fields: Fields,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const values: Record<string, unknown> = { ...patch };
  const instant = Date.now();

  for (const [name, field] of Object.entries(fields) as [string, Field][]) {
    if (Lifecycle.of(field).stampedOnUpdate() && values[name] === undefined)
      values[name] = new Date(instant);
  }

  return values;
}
