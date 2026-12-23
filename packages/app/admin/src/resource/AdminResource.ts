import { FieldSet, Shapes, type Entity } from '@fougere/schema';
import type { CardOp } from '@fougere/core/contract';
import { EntityTable, FieldLabel, type TableColumn } from '@fougere/app/client';
import { AdminAction } from './AdminAction.js';
import { AdminForm } from './AdminForm.js';
import type { ResourceSettings } from './ResourceSettings.js';

/** What a resource is read from: its address, what it serves, and the row its reads answer. */
export interface ResourceSource {
  frond: string;
  name: string;
  operations: readonly CardOp[];
  /** What a list shows of a row, and what one row says of itself: a list may answer less. */
  rows: Entity;
  row: Entity;
  schemaOf(operation: CardOp | undefined): Entity | undefined;
  resolve(name: string): Entity | undefined;
}

/** What the filters of a list ask: a text looked for, or one value among some. */
export type ListFilter =
  | { kind: 'search'; name: string; label: string }
  | { kind: 'select'; name: string; label: string; options: (string | number)[] }
  | { kind: 'boolean'; name: string; label: string }
  | { kind: 'reference'; name: string; label: string; to: string };

/** One address of the app as its screens: a list, a row, two forms, and what else can be done. */
export class AdminResource {
  static readonly SHARED: ReadonlySet<string> = new Set(['list', 'findById', 'create', 'update', 'delete']);

  /** Beyond this many a list no longer fits a screen; the others are one click away. */
  private static readonly COLUMNS = 6;

  private static readonly LONG_TEXT = 200;

  readonly name: string;

  readonly frond: string;

  readonly label: string;

  readonly isHidden: boolean;

  /** The field that identifies a row, whatever it is called. */
  readonly primary: string;

  /** The field that names a row to a reader, its primary when none does. */
  readonly title: string;

  /** Every field a list may show, those out of `defaultColumns` hidden until asked for. */
  readonly columns: readonly TableColumn[];

  readonly defaultColumns: readonly string[];

  /** Every field one row shows. */
  readonly details: readonly TableColumn[];

  readonly createForm?: AdminForm;

  readonly updateForm?: AdminForm;

  readonly rowActions: readonly AdminAction[];

  /** The commands about no row in particular. */
  readonly pageActions: readonly AdminAction[];

  /** Whether `list` takes options; one that takes none answers every row at once. */
  readonly isPaged: boolean;

  readonly filters: readonly ListFilter[];

  private readonly served: ReadonlySet<string>;

  constructor(source: ResourceSource, settings: ResourceSettings = {}) {
    const { operations, rows, row } = source;
    const operation = (name: string): CardOp | undefined => operations.find((one) => one.name === name);
    const formOf = (name: string): AdminForm | undefined => {
      const input = operation(name) && (source.schemaOf(operation(name)) ?? row);

      return input && new AdminForm(input, source.name, settings);
    };
    const primary = FieldSet.of(rows.getFields()).primary ?? FieldSet.of(row.getFields()).primary;
    if (primary === undefined) throw new Error(`The rows of '${source.name}' have no primary field.`);

    this.name = source.name;
    this.frond = source.frond;
    this.label = settings.label ?? FieldLabel.words(source.name);
    this.isHidden = settings.hidden === true;
    this.primary = primary;
    this.served = new Set(operations.map(({ name }) => name));
    this.columns = AdminResource.columnsOf(rows, source.name, settings);
    this.details = AdminResource.columnsOf(row, source.name, settings);
    this.title = AdminResource.titleOf(this.columns, primary);
    this.defaultColumns = this.fitting(rows);
    this.createForm = formOf('create');
    this.updateForm = formOf('update');
    this.isPaged = operation('list')?.params.some(({ from }) => from === 'query') ?? false;
    this.filters = this.isPaged ? this.filtersOf(rows) : [];

    const actions = operations
      .filter(({ name, kind }) => kind === 'command' && !AdminResource.SHARED.has(name) && !settings.operations?.[name]?.hidden)
      .map((one) => new AdminAction(source.name, one, (name) => source.resolve(name), settings));
    this.rowActions = actions.filter(({ rowParameter }) => rowParameter !== undefined);
    this.pageActions = actions.filter(({ rowParameter }) => rowParameter === undefined);
  }

  serves(operation: 'list' | 'findById' | 'create' | 'update' | 'delete'): boolean {
    return this.served.has(operation);
  }

  /** The columns through which its rows name a row of another resource. */
  referencesTo(name: string): TableColumn[] {
    return this.isPaged ? this.columns.filter(({ to }) => to === name) : [];
  }

  private static columnsOf(entity: Entity, key: string, settings: ResourceSettings): TableColumn[] {
    return new EntityTable(entity, key).columns
      .filter(({ name }) => !settings.fields?.[name]?.hidden)
      .map((column) => ({ ...column, label: settings.fields?.[column.name]?.label ?? (column.render === 'link' ? column.label.replace(/ id$/, '') : column.label) }));
  }

  private static titleOf(columns: readonly TableColumn[], primary: string): string {
    return columns.find(({ name, render }) => render === 'text' && name !== primary)?.name ?? primary;
  }

  /** The name first, then what a reader compares: neither the identifier nor a text too long for a cell. */
  private fitting(rows: Entity): string[] {
    const fields = rows.getFields();
    const isShort = ({ name, render }: TableColumn): boolean =>
      name !== this.primary && render !== 'json' && (Shapes.of(fields[name]?.shape).base?.maxLength ?? 0) < AdminResource.LONG_TEXT;
    const names = this.columns.filter(isShort).map(({ name }) => name);

    return [...new Set([this.title, ...names])].slice(0, AdminResource.COLUMNS);
  }

  private filtersOf(rows: Entity): ListFilter[] {
    const fields = rows.getFields();

    return this.columns.flatMap(({ name, label, to }): ListFilter[] => {
      if (to) return [{ kind: 'reference', name, label, to }];

      const type = Shapes.typeOf(fields[name]?.shape);
      if (type === 'boolean') return [{ kind: 'boolean', name, label }];
      if (type === 'choice') return [{ kind: 'select', name, label, options: Shapes.of(fields[name]?.shape).base!.enum!.filter((value) => value !== null) as (string | number)[] }];

      return type === 'text' && name === this.title && name !== this.primary ? [{ kind: 'search', name, label }] : [];
    });
  }
}
