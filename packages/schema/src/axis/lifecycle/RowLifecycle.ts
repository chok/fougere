import type { Fields } from '../../field/Fields.js';
import { Lifecycle } from './Lifecycle.js';

type Row = Record<string, unknown>;

/**
 * Fills what nobody writes by hand in a row.
 * Ex: `new RowLifecycle(Post.getFields()).create({ title: 'Hello' })` adds the id and the dates.
 */
export class RowLifecycle {
  constructor(private readonly fields: Fields) {}

  create(input: Row): Row {
    const row: Row = { ...input };
    const instant = Date.now();
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) continue;
      const initial = Lifecycle.of(field).initialValue(instant);
      if (initial) row[name] = initial.value;
    }

    return row;
  }

  update(patch: Row): Row {
    const row: Row = { ...patch };
    const instant = Date.now();
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] === undefined && Lifecycle.of(field).update === 'now') row[name] = new Date(instant);
    }

    return row;
  }
}
