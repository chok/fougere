import { ValidationFailedError } from '@fougere/error';
import { dequal } from 'dequal';
import { EmbeddedFields } from '../../field/EmbeddedFields.js';
import { FieldSet } from '../../field/FieldSet.js';
import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';
import { dotted } from '../../lib/ValidationResult.js';
import { InputRefusal } from '../../lib/InputRefusal.js';
import { Boundary } from '../boundary/Boundary.js';
import { Lifecycle } from './Lifecycle.js';

type Row = Record<string, unknown>;

/**
 * Fills what nobody writes by hand in a row, and in the entities it holds.
 * Ex: `new RowLifecycle(Post.getFields()).create({ title: 'Hello' })` adds the id and the dates.
 */
export class RowLifecycle {
  constructor(private readonly fields: Fields, private readonly path: readonly string[] = [], private readonly isUpsert = false) {}

  create(input: Row): Row {
    return this.fill(input, {}, Date.now());
  }

  /** Takes the row as it is stored when `needsStored` says so. */
  update(patch: Row, stored: Row = {}): Row {
    const row: Row = { ...patch };
    const instant = Date.now();
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) row[name] = this.inside(name, field, row[name], stored[name], instant);
      else if (Lifecycle.of(field).update === 'now') row[name] = new Date(instant);
    }

    return row;
  }

  /** A change that writes everything it states, what is written once included. */
  upsert(input: Row, stored?: Row): Row {
    return new RowLifecycle(this.fields, this.path, true).update(input, stored);
  }

  /** The patch changes an entity in a field: what is stored says what stays of it. */
  needsStored(patch: Row): boolean {
    return Object.entries(this.fields).some(([name, { shape }]) => EmbeddedFields.of(shape)?.holds(patch[name]) ?? false);
  }

  private fill(input: Row, stored: Row, instant: number): Row {
    const row: Row = { ...input };
    for (const [name, field] of Object.entries(this.fields)) {
      if (row[name] !== undefined) row[name] = this.inside(name, field, row[name], stored[name], instant);
      else {
        const initial = Lifecycle.of(field).initialValue(instant);
        if (initial) row[name] = initial.value;
      }
    }

    return row;
  }

  /** An entity in a field is filled when it is new, and changed when it was there. */
  private inside(name: string, { shape }: Field, value: unknown, stored: unknown, instant: number): unknown {
    const embedded = EmbeddedFields.of(shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);
    const lifecycle = new RowLifecycle(embedded.fieldsOf(row), [...this.path, name], this.isUpsert);
    const before = embedded.holds(stored) ? embedded.toRow(stored) : {};
    const next = embedded.isList
      ? lifecycle.fill(row, RowLifecycle.byPosition(row, Object.values(before), embedded.keyOfItems), instant)
      : lifecycle.change(row, before, instant);

    return Object.keys(next).some((key) => next[key] !== row[key]) ? embedded.toValue(next) : value;
  }

  /** Each item of a list, under its position now, as it was stored. */
  private static byPosition(items: Row, stored: readonly unknown[], key: string | undefined): Row {
    if (key === undefined) return {};
    const byKey = new Map(stored.map((item) => [EmbeddedFields.keyText((item as Row | null)?.[key]), item]));

    return Object.fromEntries(Object.entries(items).map(([position, item]) => [position, byKey.get(EmbeddedFields.keyText((item as Row | null | undefined)?.[key]))]));
  }

  private change(row: Row, stored: Row, instant: number): Row {
    const key = FieldSet.of(this.fields).primary;
    const isStored = Object.keys(stored).length > 0;
    if (!isStored || (key !== undefined && EmbeddedFields.keyText(row[key]) !== EmbeddedFields.keyText(stored[key]))) return this.whole(this.fill(row, {}, instant));
    this.refuseRewritten(row, stored);

    const stays = Object.entries(this.fields)
      .filter(([name, field]) => row[name] === undefined && stored[name] !== undefined && (key !== undefined || Boundary.of(field).in === 'closed'));
    const next = this.whole(this.fill({ ...row, ...Object.fromEntries(stays.map(([name]) => [name, stored[name]])) }, stored, instant));
    if (dequal(RowLifecycle.asJson(next), RowLifecycle.asJson(stored))) return next;

    for (const [name, field] of stays) if (Lifecycle.of(field).update === 'now') next[name] = new Date(instant);

    return next;
  }

  /** One sent in part, that nothing stored completes. */
  private whole(row: Row): Row {
    this.refuse(InputRefusal.required, (name, field) => row[name] === undefined && field.lifecycle?.create === undefined && Boundary.of(field).in !== 'closed');

    return row;
  }

  private refuseRewritten(row: Row, stored: Row): void {
    if (this.isUpsert) return;
    this.refuse(InputRefusal.immutable, (name, field) =>
      row[name] !== undefined && Boundary.of(field).in !== 'closed' && Lifecycle.of(field).update === 'forbidden'
        && !dequal(RowLifecycle.asJson([row[name]]), RowLifecycle.asJson([stored[name] ?? null])));
  }

  private refuse(message: string, isRefused: (name: string, field: Field) => boolean): void {
    const refused = Object.entries(this.fields).filter(([name, field]) => isRefused(name, field)).map(([name]) => ({ path: [...this.path, name], message }));
    if (refused.length === 0) return;

    throw new ValidationFailedError(refused.map(({ path }) => `${dotted(path)}: ${message}`).join(', '), { details: refused });
  }

  private static asJson(value: unknown): unknown {
    return JSON.parse(JSON.stringify(value));
  }
}
