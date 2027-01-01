import type { Change } from '@fougere/schema';
import { dequal } from 'dequal';
import type { Dialect } from '../dialect/Dialect.js';
import { SqlName } from '../SqlName.js';
import type { Column } from '../table/Column.js';
import type { Table } from '../table/Table.js';
import { Refusal } from './Refusal.js';
import type { StepChange } from './StepChange.js';

type Of<Kind extends Change['kind']> = Extract<Change, { kind: Kind }>;

/** What becomes of one change: something to run, a column kept, a refusal — or nothing. */
export type Decision =
  | { change: StepChange }
  | { keptColumn: string }
  | { refusal: Refusal }
  | undefined;

/** The changes of one entity, and what each asks of its table. */
export class EntityStep {
  constructor(
    private readonly entity: string,
    private readonly table: Table,
    private readonly changes: readonly Change[],
    private readonly dialect: Dialect,
  ) {}

  decisions(): Decision[] {
    return this.changes.map((change) => this.decide(change));
  }

  private decide(change: Change): Decision {
    switch (change.kind) {
      case 'renamed':
        return this.applyChange({
          kind: 'renameColumn',
          table: this.table.name,
          from: SqlName.column(change.from),
          to: SqlName.column(change.to),
        });
      case 'removed':
        return this.removed(change);
      case 'added':
        return this.added(change);
      case 'required':
        return change.to
          ? this.refuse(
              change.field,
              'became required — rows written before it may hold nothing. Declare a default, or keep it optional',
            )
          : undefined;
      case 'retyped':
        return this.retyped(change);
      case 'reshaped':
        return this.refuse(
          change.field,
          'bounds moved — the facade enforces them, the table keeps its old CHECK until you migrate it',
        );
      case 'restated':
        return this.restated(change);
    }
  }

  private removed({ field }: Of<'removed'>): Decision {
    const column = SqlName.column(field);

    return this.table.column(field)
      ? { keptColumn: column }
      : this.applyChange({ kind: 'dropColumn', table: this.table.name, column });
  }

  private added({ field, required }: Of<'added'>): Decision {
    if (!required || this.table.column(field)?.default !== undefined) return undefined;

    return { refusal: Refusal.requiredWithoutValue(this.entity, field) };
  }

  private retyped(change: Of<'retyped'>): Decision {
    const { field, from, to } = change;
    const rename = this.changes.find(
      (one): one is Of<'renamed'> =>
        one.kind === 'renamed' && (one.from === field || one.to === field),
    );
    const definition = this.table.column(rename?.to ?? field);
    if (!definition || !this.isWidening(change)) {
      return this.refuse(
        field,
        `type moved ${from.join('|')} → ${to.join('|')} — no conversion is derivable, write the migration`,
      );
    }
    const refusal = this.dialect.widenRefusal(this.isReferenced(definition));
    if (refusal) return this.refuse(field, refusal);
    const before = rename ? SqlName.column(rename.from) : definition.name;

    return this.applyChange({
      kind: 'widenColumn',
      table: this.table.name,
      column: definition.name,
      before,
    });
  }

  private restated(change: Of<'restated'>): Decision {
    const { field } = change;
    if (change.axis === 'boundary') return undefined;
    if (change.axis === 'lifecycle') {
      const [was, is] = [this.defaultIn(change.from), this.defaultIn(change.to)];

      return was === is
        ? undefined
        : this.refuse(
            field,
            `default moved ${was} → ${is} — the table keeps the old one, and nothing here alters a DEFAULT`,
          );
    }

    const { from = {}, to = {} } = change;
    if (from.primary !== to.primary)
      return this.refuse(
        field,
        'primary moved — a key is not something a step may take from live rows',
      );
    if (!this.isKept(from.unique, to.unique))
      return this.refuse(
        field,
        'no longer unique — nothing drops an index today, so the table still refuses a second row',
      );
    if (!dequal(from.relation, to.relation))
      return this.refuse(
        field,
        'relation moved — a foreign key is a constraint, and nothing here alters one',
      );

    return from.index && !to.index
      ? this.refuse(
          field,
          'index gone — nothing drops an index today, so the table keeps it',
        )
      : undefined;
  }

  /** Whether what was unique still is; what becomes so is an index to create, refused then if the rows contradict it. */
  private isKept(from: readonly unknown[] = [], to: readonly unknown[] = []): boolean {
    return from.every((group) => to.some((one) => dequal(one, group)));
  }

  /** Every value the column holds is still one, null included. */
  private isWidening({ from, to }: Of<'retyped'>): boolean {
    return (
      from.includes('integer') &&
      dequal(
        [...to].sort(),
        from.map((type) => (type === 'integer' ? 'number' : type)).sort(),
      )
    );
  }

  /** Whether a default, a CHECK or an index reads the column. */
  private isReferenced(column: Column): boolean {
    return (
      column.default !== undefined ||
      column.bounds !== undefined ||
      this.table.isKeyed(column)
    );
  }

  /** The literal default a rule states, as a message shows it. */
  private defaultIn(rules: { create?: unknown } | undefined): string {
    const create = rules?.create;

    return create && typeof create === 'object' && 'value' in create
      ? JSON.stringify(create.value)
      : 'none';
  }

  private applyChange(change: StepChange): Decision {
    return { change };
  }

  private refuse(field: string, reason: string): Decision {
    return { refusal: new Refusal(this.entity, field, reason) };
  }
}
