/** The form contract — state, validation, submission, error mapping. */
import { reactive, computed, onMounted } from 'vue';
import { useRequestFetch } from '#imports';
import { lowerFirst, validationErrorsOf } from '@fougere/core/contract';
import { useCommand } from './useFougereData.js';
import { Choices, LatestRequest, facadeOf, formFieldsOf, openingOf, payloadOf, errorsByField, type Choice, type Fetcher, type SchemaView, type FormField, type FormErrors, type FormFieldName, type FormRow, type FormValues, type FormOptions } from '@fougere/app/client';

export type { FormOptions };

export function useFormFor<E extends SchemaView>(entity: E, options: FormOptions = {}) {
  const entityKey = lowerFirst(entity.name);
  const fields = formFieldsOf(entity, entityKey);

  const values = reactive<Record<string, unknown>>(openingOf(fields, options.initial));
  const errors = reactive<Record<string, string>>({});
  const command = useCommand(options.to ?? facadeOf(entity), options.op ?? 'create');
  const fetcher = useRequestFetch() as Fetcher;
  const choices = reactive<Record<string, Choice[]>>({});
  const searchable = reactive<Record<string, boolean>>({});

  const latest = new LatestRequest();

  async function search(name: FormFieldName<E>, text = ''): Promise<void> {
    const reference = fields.find((field) => field.name === name)?.reference;
    if (!reference) return;
    const isLatest = latest.start(name);
    try {
      const offer = await Choices.of(fetcher, reference, text);
      if (!isLatest()) return;
      choices[name] = offer.choices;
      if (!text) searchable[name] = offer.more;
    } catch (refusal) {
      if (isLatest()) errors[name] = (refusal as Error).message;
    }
  }

  onMounted(() => {
    for (const field of fields) if (field.reference) void search(field.name);
  });

  function clearErrors() {
    for (const key of Object.keys(errors)) delete errors[key];
  }

  function validator(): boolean {
    clearErrors();
    const result = entity.validate(payloadOf(entity, values));
    if (result.success) return true;
    Object.assign(errors, errorsByField<E>(result.errors));

    return false;
  }

  async function submit(): Promise<FormRow<E> | null> {
    if (!validator()) return null;
    const answer = await command.execute({ params: options.params, input: payloadOf(entity, values) });
    const refusals = command.error.value && validationErrorsOf(command.error.value);
    if (refusals) Object.assign(errors, errorsByField<E>(refusals));
    if (answer !== null && !options.initial) Object.assign(values, openingOf(fields));

    return answer as FormRow<E> | null;
  }

  return {
    fields,
    /**
     * The same fields, keyed by name, for a form that binds its inputs one at a time.
     * Ex: `v-bind="fieldsByName.email.attrs"`.
     */
    fieldsByName: Object.fromEntries(fields.map((f) => [f.name, f])) as Partial<Record<FormFieldName<E>, FormField<FormFieldName<E>>>>,
    values: values as FormValues<E>,
    errors: errors as FormErrors<E>,
    choices: choices as Partial<Record<FormFieldName<E>, Choice[]>>,
    /** Per reference field: its target holds more rows than one load offers, so a search is worth showing. */
    searchable: searchable as Partial<Record<FormFieldName<E>, boolean>>,
    search,
    submit,
    loading: command.loading,
    /** Non-validation failure of the last submit (unreachable host, conflict…). */
    error: command.error,
    valid: computed(() => Object.keys(errors).length === 0),
  };
}
