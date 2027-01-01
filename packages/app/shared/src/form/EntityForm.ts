import { validationErrorsOf } from '@fougere/core/contract';
import {
  lowerFirst,
  Shapes,
  Visibility,
  type SchemaView,
  type Shape,
  type ValidationError,
} from '@fougere/schema';
import type { FormField } from './FormField.js';
import type { FormErrors, FormFieldName, FormValues } from './FormRow.js';
import { InputField } from './InputField.js';
import { LocalDate } from './LocalDate.js';

/**
 * The form an entity gives: its fields, the values it opens on, what it sends and what is refused.
 * Ex: `new EntityForm(Product).fields`.
 */
export class EntityForm<E extends SchemaView> {
  readonly fields: FormField<FormFieldName<E>>[];

  constructor(
    private readonly entity: E,
    key: string = lowerFirst(entity.name),
  ) {
    this.fields = Object.entries(new Visibility(entity.getFields()).input).map(
      ([name, field]) => new InputField(name, field).describe(key),
    );
  }

  get fieldsByName(): Partial<Record<FormFieldName<E>, FormField<FormFieldName<E>>>> {
    return Object.fromEntries(this.fields.map((field) => [field.name, field])) as Partial<
      Record<FormFieldName<E>, FormField<FormFieldName<E>>>
    >;
  }

  /** What the form opens on: `initial`, a `null` included, else the declared defaults; a date as its control shows it. */
  opening(row?: object | null): FormValues<E> {
    const initial = new Visibility(this.entity.getFields()).toSend({ ...row });

    return Object.fromEntries(
      this.fields.map(({ name, control, default: born }) => {
        const value = initial[name] === undefined ? born : initial[name];

        return [name, control === 'date' ? LocalDate.textOf(value) : value];
      }),
    ) as FormValues<E>;
  }

  /** The body the values make: an empty control is `null` where the field admits it, else absent. */
  payload(values: Record<string, unknown>): Record<string, unknown> {
    const fields = this.entity.getFields();

    return Object.fromEntries(
      Object.entries(values).flatMap(([name, value]) => {
        const shape = fields[name]?.shape;
        if (value === undefined || value === '')
          return Shapes.isNullable(shape) ? [[name, null]] : [];

        return [[name, EntityForm.read(shape, value)]];
      }),
    );
  }

  /** What a control holds, as its field reads it: a day and an hour typed without a zone are those of who types them. */
  static read(shape: Shape | undefined, value: unknown): unknown {
    return Shapes.typeOf(shape) === 'date' && LocalDate.isText(value)
      ? LocalDate.instantOf(value)
      : Shapes.fromText(shape, value);
  }

  /** What the entity refuses in these values, before anything is sent. */
  validate(values: Record<string, unknown>): FormErrors<E> {
    const result = this.entity.validate(this.payload(values));

    return result.success ? {} : EntityForm.errorsByField<E>(result.errors);
  }

  /** What the app refused in the values it was sent, when that is why the call failed. */
  errorsIn(failure: unknown): FormErrors<E> | undefined {
    const refusals = validationErrorsOf(failure);

    return refusals && EntityForm.errorsByField<E>(refusals);
  }

  /** The failure a form says beside its fields: nothing when each refusal is already under the field it is about. */
  errorBeside<Failure>(failure: Failure | null): Failure | null {
    const names = new Set<string>(this.fields.map(({ name }) => name));
    const refusals = validationErrorsOf(failure);
    const isUnderFields =
      refusals !== undefined &&
      refusals.length > 0 &&
      refusals.every(({ path: [field] }) => field !== undefined && names.has(field));

    return isUnderFields ? null : failure;
  }

  /** The first message of each refused field. */
  static errorsByField<E>(errors: readonly ValidationError[]): FormErrors<E> {
    const messages: Record<string, string> = {};
    for (const {
      path: [field],
      message,
    } of errors) {
      if (field !== undefined) messages[field] ??= message;
    }

    return messages as FormErrors<E>;
  }
}
