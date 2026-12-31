import { EmbeddedFields } from '../../field/EmbeddedFields.js';
import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';
import { Lifecycle } from './Lifecycle.js';

type Row = Record<string, unknown>;

/**
 * Fills what nobody writes by hand in a row, and in the entities it holds.
 * Ex: `new RowLifecycle(Post.getFields()).create({ title: 'Hello' })` adds the id and the dates.
 */
export class RowLifecycle {
  constructor(private readonly fields: Fields, private readonly instant?: number) {}

  create(input: Row): Row {
    const row: Row = { ...input };
    const instant = this.instant ?? Date.now();
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) row[name] = RowLifecycle.fillInside(field, row[name], instant);
      else {
        const initial = Lifecycle.of(field).initialValue(instant);
        if (initial) row[name] = initial.value;
      }
    }

    return row;
  }

  update(patch: Row): Row {
    const row: Row = { ...patch };
    const instant = this.instant ?? Date.now();
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) row[name] = RowLifecycle.fillInside(field, row[name], instant);
      else if (Lifecycle.of(field).update === 'now') row[name] = new Date(instant);
    }

    return row;
  }

  /** The value itself when nothing is missing inside. */
  private static fillInside({ shape }: Field, value: unknown, instant: number): unknown {
    const embedded = EmbeddedFields.of(shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);
    const filled = new RowLifecycle(embedded.fieldsOf(row), instant).create(row);

    return Object.keys(filled).some((name) => filled[name] !== row[name]) ? embedded.toValue(filled) : value;
  }
}
