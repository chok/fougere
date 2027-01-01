import { FieldSet, pluralOf, type Entity } from '@fougere/schema';
import type { CardOp } from '@fougere/core/contract';
import { FieldLabel } from '@fougere/app/client';
import { AdminAction } from './AdminAction.js';
import type { AdminColumn } from './AdminColumn.js';
import { AdminForm } from './AdminForm.js';
import type { ListFilter } from './ListFilter.js';
import type { ResourceSettings } from './ResourceSettings.js';
import { RowColumns } from './RowColumns.js';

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

/** One address of the app as its screens: a list, a row, two forms, and what else can be done. */
export class AdminResource {
  static readonly SHARED: ReadonlySet<string> = new Set([
    'list',
    'findById',
    'create',
    'update',
    'delete',
  ]);

  readonly name: string;

  readonly frond: string;

  /** One of its rows, `Order`; several are its `plural`. */
  readonly label: string;

  readonly plural: string;

  /** What the project says of its place in the menu, which the model decides of when it says nothing. */
  readonly isHidden: boolean | undefined;

  /** The field that identifies a row, whatever it is called. */
  readonly primary: string;

  /** What a list shows of a row, and what one row says of itself. */
  readonly list: RowColumns;

  readonly page: RowColumns;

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
    const operation = (name: string): CardOp | undefined =>
      operations.find((one) => one.name === name);
    const formOf = (name: string): AdminForm | undefined => {
      const input = operation(name) && (source.schemaOf(operation(name)) ?? row);

      return input && new AdminForm(input, source.name, settings);
    };
    const primary =
      new FieldSet(rows.getFields()).primary ?? new FieldSet(row.getFields()).primary;
    if (primary === undefined)
      throw new Error(`The rows of '${source.name}' have no primary field.`);

    this.name = source.name;
    this.frond = source.frond;
    this.label = FieldLabel.words(source.name);
    this.plural = settings.label ?? FieldLabel.words(pluralOf(source.name));
    this.isHidden = settings.hidden;
    this.primary = primary;
    this.served = new Set(operations.map(({ name }) => name));
    this.list = new RowColumns(rows, source.name, primary, settings);
    this.page = new RowColumns(row, source.name, primary, settings);
    this.createForm = formOf('create');
    this.updateForm = formOf('update');
    this.isPaged =
      operation('list')?.params.some(({ from }) => from === 'query') ?? false;
    this.filters = this.isPaged ? this.list.filters : [];

    const actions = operations
      .filter(
        ({ name, kind }) =>
          kind === 'command' &&
          !AdminResource.SHARED.has(name) &&
          !settings.operations?.[name]?.hidden,
      )
      .map(
        (one) =>
          new AdminAction(source.name, one, (name) => source.resolve(name), settings),
      );
    this.rowActions = actions.filter(({ rowParameter }) => rowParameter !== undefined);
    this.pageActions = actions.filter(({ rowParameter }) => rowParameter === undefined);
  }

  serves(operation: 'list' | 'findById' | 'create' | 'update' | 'delete'): boolean {
    return this.served.has(operation);
  }

  /** Whether something names its rows to a reader; an order line is known by its order alone. */
  isNamed(): boolean {
    return this.list.title !== undefined;
  }

  /** The field its rows are chosen by among others. */
  choiceField(): string {
    return this.list.title?.name ?? this.primary;
  }

  /** What a reader calls this row. */
  nameOf(row: Record<string, unknown>): string {
    return String(row[this.choiceField()] ?? row[this.primary] ?? row.id);
  }

  /** The columns through which its rows name a row of another resource. */
  referencesTo(name: string): AdminColumn[] {
    return this.isPaged ? this.list.all.filter(({ to }) => to === name) : [];
  }
}
