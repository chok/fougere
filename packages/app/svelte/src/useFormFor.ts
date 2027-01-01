/** The form contract — state, validation, submission, error mapping. */
import { FougereError } from '@fougere/core/contract';
import { writable, derived, get, type Readable, type Writable } from 'svelte/store';
import {
  Choices,
  EntityForm,
  facadeOf,
  Submission,
  fetcher,
  type Choice,
  type SchemaView,
  type FormErrors,
  type FormFieldName,
  type FormRow,
  type FormValues,
  type FormOptions,
} from '@fougere/app/client';
import { useCommand } from './useFougereData/CommandStore.js';

export type { FormOptions };

export function useFormFor<E extends SchemaView>(entity: E, options: FormOptions = {}) {
  const form = new EntityForm(entity);
  const references = new Choices(fetcher, form.fields);

  const values: Writable<FormValues<E>> = writable(form.opening(options.initial));
  const errors = writable<FormErrors<E>>({});
  const submission = new Submission();
  const command = useCommand(options.to ?? facadeOf(entity), options.op ?? 'create');
  const choices = writable<Partial<Record<FormFieldName<E>, Choice[]>>>({});
  const searchable = writable<Partial<Record<FormFieldName<E>, boolean>>>({});

  async function search(name: FormFieldName<E>, text = ''): Promise<void> {
    try {
      const offer = await references.search(name, text, get(values)[name]);
      if (!offer) return;
      choices.update((current) => ({ ...current, [name]: offer.choices }));
      if (!text) searchable.update((current) => ({ ...current, [name]: offer.more }));
    } catch (refusal) {
      errors.update((current) => ({
        ...current,
        [name]: FougereError.from(refusal).message,
      }));
    }
  }

  if (typeof window !== 'undefined') {
    for (const field of form.fields) if (field.reference) void search(field.name);
  }

  function validator(): boolean {
    const refused = form.validate(get(values));
    errors.set(refused);

    return Object.keys(refused).length === 0;
  }

  const submit = (): Promise<FormRow<E> | null> => submission.run(send);

  async function send(): Promise<FormRow<E> | null> {
    if (!validator()) return null;
    const answer = await command.execute({
      params: options.params,
      input: form.payload(get(values)),
    });
    const refused = form.errorsIn(get(command).error);
    if (refused) errors.set(refused);
    if (answer !== null && !options.initial) values.set(form.opening());

    return answer as FormRow<E> | null;
  }

  const valid: Readable<boolean> = derived(
    errors,
    ($errors) => Object.keys($errors).length === 0,
  );

  return {
    fields: form.fields,
    /**
     * The same fields, keyed by name, for a form that binds its inputs one at a time.
     * Ex: `{...fieldsByName.email.attrs}`.
     */
    fieldsByName: form.fieldsByName,
    values,
    errors,
    choices,
    /** Per reference field: its target holds more rows than one load offers, so a search is worth showing. */
    searchable,
    search,
    submit,
    validator,
    valid,
    /** `{ loading, error }` of the last submit; `error` is what no field says, a conflict or an app out of reach. */
    command: derived(command, ($command) => ({
      ...$command,
      error: form.errorBeside($command.error),
    })),
  };
}
