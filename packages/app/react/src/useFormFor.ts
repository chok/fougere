'use client';
/** The form contract — state, validation, submission, error mapping. */
import { FougereError } from '@fougere/core/contract';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useCommand } from './useFougereData.js';

export type { FormOptions };

export function useFormFor<E extends SchemaView>(entity: E, options: FormOptions = {}) {
  const form = useMemo(() => new EntityForm(entity), [entity]);
  const references = useMemo(() => new Choices(fetcher, form.fields), [form]);

  const [values, setValues] = useState<FormValues<E>>(() =>
    form.opening(options.initial),
  );
  const [errors, setErrors] = useState<FormErrors<E>>({});
  const filled = useRef(values);
  filled.current = values;
  const submission = useRef(new Submission());
  const command = useCommand(options.to ?? facadeOf(entity), options.op ?? 'create');
  const [choices, setChoices] = useState<Partial<Record<FormFieldName<E>, Choice[]>>>({});
  const [searchable, setSearchable] = useState<
    Partial<Record<FormFieldName<E>, boolean>>
  >({});

  const search = useCallback(
    async (name: FormFieldName<E>, text = '') => {
      try {
        const offer = await references.search(name, text, filled.current[name]);
        if (!offer) return;
        setChoices((current) => ({ ...current, [name]: offer.choices }));
        if (!text) setSearchable((current) => ({ ...current, [name]: offer.more }));
      } catch (refusal) {
        setErrors((current) => ({
          ...current,
          [name]: FougereError.from(refusal).message,
        }));
      }
    },
    [references],
  );

  useEffect(() => {
    for (const field of form.fields) if (field.reference) void search(field.name);
  }, [form, search]);

  const setValue = useCallback((name: FormFieldName<E>, value: unknown) => {
    setValues((current) => ({ ...current, [name]: value }));
  }, []);

  const validator = useCallback((): boolean => {
    const refused = form.validate(values);
    setErrors(refused);

    return Object.keys(refused).length === 0;
  }, [form, values]);

  const send = useCallback(async (): Promise<FormRow<E> | null> => {
    if (!validator()) return null;
    const answer = await command.execute({
      params: options.params,
      input: form.payload(values),
    });
    if (answer !== null && !options.initial) setValues(form.opening());

    return answer as FormRow<E> | null;
  }, [validator, command, options.params, options.initial, form, values]);
  const submit = useCallback(() => submission.current.run(send), [send]);

  const shown =
    Object.keys(errors).length === 0 ? (form.errorsIn(command.error) ?? errors) : errors;
  const fieldsByName = useMemo(() => form.fieldsByName, [form]);

  return {
    fields: form.fields,
    /**
     * The same fields, keyed by name, for a form that binds its inputs one at a time.
     * Ex: `{...fieldsByName.email.attrs}`.
     */
    fieldsByName,
    values,
    setValue,
    errors: shown,
    choices,
    /** Per reference field: its target holds more rows than one load offers, so a search is worth showing. */
    searchable,
    search,
    submit,
    loading: command.loading,
    /** What the last submit was refused for, when no field says it: a conflict, an app out of reach. */
    error: form.errorBeside(command.error),
    valid: Object.keys(shown).length === 0,
  };
}
