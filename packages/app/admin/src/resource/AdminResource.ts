import { FieldSet, Lifecycle, pluralOf, Shapes, type Entity, type ShapeType } from '@fougere/schema';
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

  /** One of its rows, `Order`; several are its `plural`. */
  readonly label: string;

  readonly plural: string;

  /** What the project says of its place in the menu, which the model decides of when it says nothing. */
  readonly isHidden: boolean | undefined;

  /** The field that identifies a row, whatever it is called. */
  readonly primary: string;

  /** The field that names a row to a reader, its primary when none does. */
  readonly title: string;

  /** What a list is read by first: the newest where the rows say when they were created. */
  readonly order: { field: string; order: 'ASC' | 'DESC' };

  /** What tells a row from another at a glance: whose it is, where it stands, how much; its name is the `title`. */
  readonly headline: readonly TableColumn[];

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

  private readonly types: ReadonlyMap<string, ShapeType | undefined>;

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
    this.label = FieldLabel.words(source.name);
    this.plural = settings.label ?? FieldLabel.words(pluralOf(source.name));
    this.isHidden = settings.hidden;
    this.types = new Map(Object.entries({ ...rows.getFields(), ...row.getFields() }).map(([field, { shape }]) => [field, Shapes.typeOf(shape)]));
    this.primary = primary;
    this.served = new Set(operations.map(({ name }) => name));
    this.columns = AdminResource.columnsOf(rows, source.name, settings);
    this.details = AdminResource.columnsOf(row, source.name, settings);
    this.title = AdminResource.titleOf(this.columns, primary);
    this.defaultColumns = this.fitting(rows);
    this.createForm = formOf('create');
    this.updateForm = formOf('update');
    this.headline = this.headlineOf(this.details);
    this.order = this.orderOf(rows);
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

  /** Whether something names its rows to a reader; an order line is known by its order alone. */
  isNamed(): boolean {
    return this.title !== this.primary;
  }

  typeOf(field: string): ShapeType | undefined {
    return this.types.get(field);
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
    const names = this.columns.filter(isShort).toSorted((one, other) => this.rankOf(one) - this.rankOf(other)).map(({ name }) => name);

    return [...new Set([...(this.isNamed() ? [this.title] : []), ...names])].slice(0, AdminResource.COLUMNS);
  }

  /** Whose it is, where it stands, how much, when, then the rest. */
  private rankOf({ name, to, render }: TableColumn): number {
    if (to) return 0;
    if (this.typeOf(name) === 'choice') return 1;

    return ['number', 'date'].includes(render) ? 2 + ['number', 'date'].indexOf(render) : 4;
  }

  private headlineOf(columns: readonly TableColumn[]): TableColumn[] {
    const others = columns.filter(({ name }) => name !== this.title && name !== this.primary);
    const first = [({ to }: TableColumn) => to !== undefined, ({ name }: TableColumn) => this.typeOf(name) === 'choice', ({ render }: TableColumn) => render === 'number'];

    return first.map((isWanted) => others.find(isWanted)).filter((column) => column !== undefined);
  }

  private orderOf(rows: Entity): AdminResource['order'] {
    const created = Object.entries(rows.getFields()).find(([name, field]) => Lifecycle.of(field).stampedAtCreate() && Lifecycle.of(field).immutable() && this.columns.some((column) => column.name === name));
    if (created) return { field: created[0], order: 'DESC' };

    return { field: 'id', order: this.isNamed() ? 'DESC' : 'ASC' };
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
