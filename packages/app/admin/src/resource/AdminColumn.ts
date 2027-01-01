import { Lifecycle, Shapes, type Field, type ShapeType } from '@fougere/schema';
import type { TableColumn } from '@fougere/app/client';
import type { ListFilter } from './ListFilter.js';
import type { ResourceSettings } from './ResourceSettings.js';

/** One field of a row as the panel shows it: under which label, and what it tells a reader. */
export class AdminColumn implements TableColumn {
  /** From this length a text does not fit a cell. */
  private static readonly LONG_TEXT = 200;

  readonly name: string;

  readonly label: string;

  readonly labelKey: string;

  readonly render: TableColumn['render'];

  /** The resource it names a row of. */
  readonly to?: string;

  readonly type: ShapeType | undefined;

  constructor(
    { name, label, labelKey, render, to }: TableColumn,
    private readonly field: Field,
    settings: ResourceSettings,
  ) {
    this.name = name;
    this.label =
      settings.fields?.[name]?.label ?? (to ? label.replace(/ id$/, '') : label);
    this.labelKey = labelKey;
    this.render = render;
    this.to = to;
    this.type = Shapes.typeOf(field.shape);
  }

  isChoice(): boolean {
    return this.type === 'choice';
  }

  isAmount(): boolean {
    return this.render === 'number';
  }

  /** Stamped when the row is created, and never after. */
  isCreationDate(): boolean {
    const lifecycle = new Lifecycle(this.field);

    return lifecycle.create?.now === true && lifecycle.update === 'forbidden';
  }

  fitsCell(): boolean {
    return (
      this.render !== 'json' &&
      (Shapes.withoutNull(this.field.shape)?.maxLength ?? 0) < AdminColumn.LONG_TEXT
    );
  }

  /** Whose the row is, where it stands, how much, when, then the rest. */
  rank(): number {
    const kinds = [
      this.to !== undefined,
      this.isChoice(),
      this.isAmount(),
      this.render === 'date',
    ];

    return kinds.includes(true) ? kinds.indexOf(true) : kinds.length;
  }

  /** What a list may be narrowed by; a text is searched when it is the name of the row. */
  filter(isTitle: boolean): ListFilter | undefined {
    const { name, label, to } = this;
    if (to) return { kind: 'reference', name, label, to };
    if (this.type === 'boolean') return { kind: 'boolean', name, label };
    if (this.isChoice())
      return {
        kind: 'select',
        name,
        label,
        options: Shapes.withoutNull(this.field.shape)!.enum!.filter(
          (value) => value !== null,
        ),
      };

    return isTitle && this.type === 'text' ? { kind: 'search', name, label } : undefined;
  }
}
