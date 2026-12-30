import { FieldSet, Lifecycle, lowerFirst, Role, Shapes, Visibility, type Field, type SchemaView, type ShapeType } from '@fougere/schema';
import { FieldLabel } from './FieldLabel.js';
import type { FormField, FormReference } from './FormField.js';

const CONTROL_BY_FORMAT: Record<string, FormField['control']> = {
  'date-time': 'date',
  email: 'email',
  uri: 'url',
};

const CONTROL_BY_TYPE: Record<Exclude<ShapeType, 'text'>, FormField['control']> = {
  choice: 'select',
  number: 'number',
  integer: 'number',
  boolean: 'boolean',
  date: 'date',
  object: 'text',
  array: 'text',
};

const INPUT_TYPES: Partial<Record<FormField['control'], NonNullable<FormField['attrs']>['type']>> = {
  email: 'email',
  url: 'url',
  number: 'number',
  date: 'datetime-local',
};

/** A field of an entity, read as the control a form shows for it. */
export class InputField {
  private readonly role: Role;
  private readonly lifecycle: Lifecycle;
  private readonly shape: ReturnType<typeof Shapes.of>;

  constructor(private readonly name: string, private readonly field: Field) {
    this.role = Role.of(field);
    this.lifecycle = Lifecycle.of(field);
    this.shape = Shapes.of(field.shape);
  }

  describe(entityKey: string): FormField {
    const { reference, options, attributes } = this;
    const initialValue = this.lifecycle.create?.value;

    return {
      name: this.name,
      control: this.control,
      required: this.isRequired(),
      ...new FieldLabel(entityKey, this.name),
      ...(this.field.shape?.description ? { description: this.field.shape.description } : {}),
      ...(this.shape.base?.type === 'array' ? { list: true as const } : {}),
      ...(options ? { options } : {}),
      ...(reference ? { reference } : {}),
      ...(Object.keys(attributes).length ? { attrs: attributes } : {}),
      ...(initialValue !== undefined ? { default: initialValue } : {}),
    };
  }

  private get control(): FormField['control'] {
    if (this.role.relation?.kind === 'one') return 'reference';
    if (this.options) return 'select';

    const type = Shapes.typeOf(this.field.shape);
    if (type && type !== 'text') return CONTROL_BY_TYPE[type];

    const { base } = this.shape;
    const format = base?.type === 'string' ? base.format : undefined;

    return (format && CONTROL_BY_FORMAT[format]) ?? 'text';
  }

  private isRequired(): boolean {
    return this.lifecycle.create === undefined && !this.shape.nullable;
  }

  private get options(): FormField['options'] {
    const { base } = this.shape;

    return base && 'enum' in base ? base.enum?.filter((value) => value !== null) : undefined;
  }

  private get reference(): FormReference | undefined {
    const target = this.role.relation?.to();
    if (!target) return undefined;

    const fields = (target as Partial<SchemaView>).getFields?.() ?? {};
    const key = FieldSet.of(fields).primary ?? 'id';
    const label = Object.entries(Visibility.of(fields).output).find(([, field]) => InputField.namesRow(field))?.[0];

    return { to: lowerFirst(target.name), key, label: label ?? key };
  }

  private static namesRow(field: Field): boolean {
    const role = Role.of(field);

    return Shapes.typeOf(field.shape) === 'text' && !role.primary && !role.relation;
  }

  private get attributes(): NonNullable<FormField['attrs']> {
    const { base } = this.shape;
    const { control } = this;
    const text = base?.type === 'string' ? base : undefined;
    const number = base?.type === 'number' || base?.type === 'integer' ? base : undefined;
    const attributes = {
      type: INPUT_TYPES[control],
      step: control === 'date' ? 'any' : undefined,
      required: (this.isRequired() && control !== 'boolean') || undefined,
      minLength: text?.minLength,
      maxLength: text?.maxLength,
      min: number?.minimum,
      max: number?.maximum,
      pattern: text?.pattern,
    };

    return Object.fromEntries(Object.entries(attributes).filter(([, value]) => value !== undefined));
  }
}
