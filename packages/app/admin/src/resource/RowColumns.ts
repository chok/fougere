import type { Entity } from '@fougere/schema';
import { EntityTable } from '@fougere/app/client';
import { AdminColumn } from './AdminColumn.js';
import type { ListFilter } from './ListFilter.js';
import type { ResourceSettings } from './ResourceSettings.js';

/** The columns of a row, and which of them one reads first. */
export class RowColumns {
  /** Beyond this many a list no longer fits a screen; the others are one click away. */
  private static readonly FITTING = 6;

  readonly all: readonly AdminColumn[];

  /** The one that names the row to a reader. */
  readonly title: AdminColumn | undefined;

  /** What tells a row from another at a glance: whose it is, where it stands, how much. */
  readonly headline: readonly AdminColumn[];

  /** What a list shows of it until asked for more: its name, then what a reader compares. */
  readonly main: readonly AdminColumn[];

  readonly filters: readonly ListFilter[];

  constructor(
    entity: Entity,
    key: string,
    private readonly primary: string,
    settings: ResourceSettings,
  ) {
    const fields = entity.getFields();
    this.all = new EntityTable(entity, key).columns
      .filter(({ name }) => !settings.fields?.[name]?.hidden)
      .map((column) => new AdminColumn(column, fields[column.name]!, settings));

    const facts = this.all.filter(({ name }) => name !== primary);
    this.title = facts.find((column) => column.render === 'text' && !column.isChoice());
    const others = facts.filter((column) => column !== this.title);
    this.headline = [
      others.find(({ to }) => to !== undefined),
      others.find((column) => column.isChoice()),
      others.find((column) => column.isAmount()),
    ].filter((column) => column !== undefined);
    this.main = [
      ...(this.title ? [this.title] : []),
      ...others
        .filter((column) => column.fitsCell())
        .toSorted((one, other) => one.rank() - other.rank()),
    ].slice(0, RowColumns.FITTING);
    this.filters = this.all.flatMap(
      (column) => column.filter(column === this.title) ?? [],
    );
  }

  /** The others, once those of `main` were shown. */
  extra(): AdminColumn[] {
    return this.all.filter((column) => !this.main.includes(column));
  }

  /** Those the headline says nothing of. */
  details(): AdminColumn[] {
    return this.all.filter(
      (column) =>
        column !== this.title &&
        column.name !== this.primary &&
        !this.headline.includes(column),
    );
  }

  /** The newest first, where the rows say when they were created. */
  order(): { field: string; order: 'ASC' | 'DESC' } {
    const created = this.all.find((column) => column.isCreationDate());

    return created
      ? { field: created.name, order: 'DESC' }
      : { field: 'id', order: this.title ? 'DESC' : 'ASC' };
  }
}
