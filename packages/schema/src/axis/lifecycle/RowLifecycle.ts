import { dequal } from 'dequal';
import { EmbeddedFields } from '../../field/EmbeddedFields.js';
import { FieldSet } from '../../field/FieldSet.js';
import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';
import { Boundary } from '../boundary/Boundary.js';
import { Lifecycle } from './Lifecycle.js';

type Row = Record<string, unknown>;

/**
 * Fills what nobody writes by hand in a row, and in the entities it holds.
 * Ex: `new RowLifecycle(Post.getFields()).create({ title: 'Hello' })` adds the id and the dates.
 */
export class RowLifecycle {
  constructor(private readonly fields: Fields, private readonly instant?: number) {}

  create(input: Row): Row {
    return this.fill(input, {}, this.instant ?? Date.now());
  }

  /** Takes the row as it is stored when `needsStored` says so. */
  update(patch: Row, stored: Row = {}): Row {
    const row: Row = { ...patch };
    const instant = this.instant ?? Date.now();
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) row[name] = RowLifecycle.inside(field, row[name], stored[name], instant);
      else if (Lifecycle.of(field).update === 'now') row[name] = new Date(instant);
    }

    return row;
  }

  /** The patch changes an entity in a field: what is stored says what stays of it. */
  needsStored(patch: Row): boolean {
    return Object.entries(this.fields).some(([name, { shape }]) => EmbeddedFields.of(shape)?.holds(patch[name]) ?? false);
  }

  private fill(input: Row, stored: Row, instant: number): Row {
    const row: Row = { ...input };
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) row[name] = RowLifecycle.inside(field, row[name], stored[name], instant);
      else {
        const initial = Lifecycle.of(field).initialValue(instant);
        if (initial) row[name] = initial.value;
      }
    }

    return row;
  }

  /** An entity in a field is filled when it is new, and changed when it was there. */
  private static inside({ shape }: Field, value: unknown, stored: unknown, instant: number): unknown {
    const embedded = EmbeddedFields.of(shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);
    const lifecycle = new RowLifecycle(embedded.fieldsOf(row));
    const before = embedded.holds(stored) ? embedded.toRow(stored) : {};
    const next = embedded.isList
      ? lifecycle.fill(row, lifecycle.byPosition(row, Object.values(before)), instant)
      : lifecycle.change(row, before, instant);

    return Object.keys(next).some((name) => next[name] !== row[name]) ? embedded.toValue(next) : value;
  }

  /** Each item of a list, under its position now, as it was stored: an item is known by its key. */
  private byPosition(items: Row, stored: readonly unknown[]): Row {
    return Object.fromEntries(Object.entries(this.fields).map(([position, { shape }]) => {
      const key = FieldSet.of(EmbeddedFields.of(shape)?.fields ?? {}).primary;
      const keyOf = (item: unknown) => (key === undefined ? undefined : (item as Row | null | undefined)?.[key]);
      const wanted = keyOf(items[position]);

      return [position, wanted === undefined ? undefined : stored.find((item) => keyOf(item) === wanted)];
    }));
  }

  private change(row: Row, stored: Row, instant: number): Row {
    const key = FieldSet.of(this.fields).primary;
    const isAnother = key !== undefined && row[key] !== undefined && row[key] !== stored[key];
    if (isAnother) return this.fill(row, {}, instant);

    const stays = Object.entries(this.fields)
      .filter(([name, field]) => row[name] === undefined && stored[name] !== undefined && (key !== undefined || Boundary.of(field).in === 'closed'));
    const next = this.fill({ ...row, ...Object.fromEntries(stays.map(([name]) => [name, stored[name]])) }, stored, instant);
    if (dequal(RowLifecycle.asJson(next), RowLifecycle.asJson(stored))) return next;

    for (const [name, field] of stays) if (Lifecycle.of(field).update === 'now') next[name] = new Date(instant);

    return next;
  }

  private static asJson(row: Row): unknown {
    return JSON.parse(JSON.stringify(row));
  }
}
