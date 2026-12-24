import { validationErrorsOf } from '@fougere/core/contract';
import { lowerFirst, Shapes, Visibility, type SchemaView, type Shape, type ValidationError } from '@fougere/schema';
import type { FormField } from './FormField.js';
import type { FormErrors, FormFieldName, FormValues } from './FormRow.js';
import { InputField } from './InputField.js';

/**
 * The form an entity gives: its fields, the values it opens on, what it sends and what is refused.
 * Ex: `new EntityForm(Product).fields`.
 */
export class EntityForm<E extends SchemaView> {
  /** What `<input type="datetime-local">` gives. */
  private static readonly WITHOUT_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

  readonly fields: FormField<FormFieldName<E>>[];

  constructor(private readonly entity: E, key: string = lowerFirst(entity.name)) {
    this.fields = Object.entries(Visibility.of(entity.getFields()).input)
      .map(([name, field]) => new InputField(name, field).describe(key)) as FormField<FormFieldName<E>>[];
  }

  get fieldsByName(): Partial<Record<FormFieldName<E>, FormField<FormFieldName<E>>>> {
    return Object.fromEntries(this.fields.map((field) => [field.name, field])) as Partial<Record<FormFieldName<E>, FormField<FormFieldName<E>>>>;
  }

  /** What the form opens on: `initial`, a `null` included, else the declared defaults. */
  opening(initial: Record<string, unknown> = {}): FormValues<E> {
    return Object.fromEntries(
      this.fields.map((field) => [field.name, initial[field.name] === undefined ? field.default : initial[field.name]]),
    ) as FormValues<E>;
  }

  /** The body the values make: an empty control is `null` where the field admits it, else absent. */
  payload(values: Record<string, unknown>): Record<string, unknown> {
    const fields = this.entity.getFields();

    return Object.fromEntries(
      Object.entries(values).flatMap(([name, value]) => {
        const shape = fields[name]?.shape;
        if (value === undefined || value === '') return Shapes.of(shape).nullable ? [[name, null]] : [];

        return [[name, EntityForm.read(shape, value)]];
      }),
    );
  }

  /** What a control holds, as its field reads it: a day and an hour typed without a zone are those of who types them. */
  static read(shape: Shape | undefined, value: unknown): unknown {
    if (typeof value !== 'string' || Shapes.typeOf(shape) !== 'date' || !EntityForm.WITHOUT_ZONE.test(value)) return Shapes.fromText(shape, value);
    const instant = new Date(value);

    return Number.isNaN(instant.getTime()) ? value : instant.toISOString();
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

  /** The first message of each refused field. */
  static errorsByField<E>(errors: readonly ValidationError[]): FormErrors<E> {
    const messages: Record<string, string> = {};
    for (const { path: [field], message } of errors) {
      if (field !== undefined) messages[field] ??= message;
    }

    return messages as FormErrors<E>;
  }
}
