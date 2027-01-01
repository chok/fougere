/** The form contract — state, validation, submission, error mapping. */
import { reactive, computed, onMounted } from 'vue';
import { useRequestFetch } from '#imports';
import { useCommand } from './useFougereData.js';
import {
  Choices,
  EntityForm,
  facadeOf,
  Submission,
  type Choice,
  type Fetcher,
  type SchemaView,
  type FormErrors,
  type FormFieldName,
  type FormRow,
  type FormValues,
  type FormOptions,
} from '@fougere/app/client';

export type { FormOptions };

export function useFormFor<E extends SchemaView>(entity: E, options: FormOptions = {}) {
  const form = new EntityForm(entity);
  const references = new Choices(useRequestFetch() as Fetcher, form.fields);

  const values = reactive<Record<string, unknown>>(form.opening(options.initial));
  const errors = reactive<Record<string, string>>({});
  const submission = new Submission();
  const command = useCommand(options.to ?? facadeOf(entity), options.op ?? 'create');
  const choices = reactive<Record<string, Choice[]>>({});
  const searchable = reactive<Record<string, boolean>>({});

  async function search(name: FormFieldName<E>, text = ''): Promise<void> {
    try {
      const offer = await references.search(name, text, values[name]);
      if (!offer) return;
      choices[name] = offer.choices;
      if (!text) searchable[name] = offer.more;
    } catch (refusal) {
      errors[name] = (refusal as Error).message;
    }
  }

  onMounted(() => {
    for (const field of form.fields) if (field.reference) void search(field.name);
  });

  function clearErrors() {
    for (const key of Object.keys(errors)) delete errors[key];
  }

  function validator(): boolean {
    clearErrors();
    Object.assign(errors, form.validate(values));

    return Object.keys(errors).length === 0;
  }

  const submit = (): Promise<FormRow<E> | null> => submission.run(send);

  async function send(): Promise<FormRow<E> | null> {
    if (!validator()) return null;
    const answer = await command.execute({
      params: options.params,
      input: form.payload(values),
    });
    Object.assign(errors, form.errorsIn(command.error.value));
    if (answer !== null && !options.initial) Object.assign(values, form.opening());

    return answer as FormRow<E> | null;
  }

  return {
    fields: form.fields,
    /**
     * The same fields, keyed by name, for a form that binds its inputs one at a time.
     * Ex: `v-bind="fieldsByName.email.attrs"`.
     */
    fieldsByName: form.fieldsByName,
    values: values as FormValues<E>,
    errors: errors as FormErrors<E>,
    choices: choices as Partial<Record<FormFieldName<E>, Choice[]>>,
    /** Per reference field: its target holds more rows than one load offers, so a search is worth showing. */
    searchable: searchable as Partial<Record<FormFieldName<E>, boolean>>,
    search,
    submit,
    loading: command.loading,
    /** What the last submit was refused for, when no field says it: a conflict, an app out of reach. */
    error: computed(() => form.errorBeside(command.error.value)),
    valid: computed(() => Object.keys(errors).length === 0),
  };
}
