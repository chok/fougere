import { Lifecycle } from './Lifecycle.js';
import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';

/** Fills the ids, the dates and the defaults of a new row. */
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

/** Fills the dates of a changed row. */
export function applyUpdate(
  fields: Fields,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const values: Record<string, unknown> = { ...patch };
  const instant = Date.now();

  for (const [name, field] of Object.entries(fields) as [string, Field][]) {
    if (Lifecycle.of(field).update === 'now' && values[name] === undefined)
      values[name] = new Date(instant);
  }

  return values;
}
