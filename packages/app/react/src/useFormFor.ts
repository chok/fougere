'use client';
/** The form contract — state, validation, submission, error mapping. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { validationErrorsOf } from '@fougere/core/contract';
import {
  Choices,
  LatestRequest,
  entityKeyOf,
  errorsByField,
  facadeOf,
  formFieldsOf,
  openingOf,
  payloadOf,
  type Choice,
  type SchemaView,
  type FormErrors,
  type FormField,
  type FormFieldName,
  type FormRow,
  type FormValues,
  type FormOptions,
} from '@fougere/app/client';
import { useCommand } from './useFougereData.js';
import { fetcher } from './transport.js';

export type { FormOptions };

export function useFormFor<E extends SchemaView>(entity: E, options: FormOptions = {}) {
  const entityKey = entityKeyOf(entity);
  const fields = useMemo(() => formFieldsOf(entity, entityKey), [entity, entityKey]);

  const [values, setValues] = useState<FormValues<E>>(() => openingOf(fields, options.initial) as FormValues<E>);
  const [errors, setErrors] = useState<FormErrors<E>>({});
  const command = useCommand(options.to ?? facadeOf(entity), options.op ?? 'create');
  const [choices, setChoices] = useState<Partial<Record<FormFieldName<E>, Choice[]>>>({});
  const [searchable, setSearchable] = useState<Partial<Record<FormFieldName<E>, boolean>>>({});

  const latest = useRef(new LatestRequest());

  const search = useCallback(async (name: FormFieldName<E>, text = '') => {
    const reference = fields.find((field) => field.name === name)?.reference;
    if (!reference) return;
    const isLatest = latest.current.start(name);
    try {
      const offer = await Choices.of(fetcher, reference, text);
      if (!isLatest()) return;
      setChoices((current) => ({ ...current, [name]: offer.choices }));
      if (!text) setSearchable((current) => ({ ...current, [name]: offer.more }));
    } catch (refusal) {
      if (isLatest()) setErrors((current) => ({ ...current, [name]: (refusal as Error).message }));
    }
  }, [fields]);

  useEffect(() => {
    for (const field of fields) if (field.reference) void search(field.name);
  }, [fields, search]);

  const setValue = useCallback((name: FormFieldName<E>, value: unknown) => {
    setValues((current) => ({ ...current, [name]: value }));
  }, []);

  const validator = useCallback((): boolean => {
    const result = entity.validate(payloadOf(entity, values));
    setErrors(result.success ? {} : errorsByField<E>(result.errors));

    return result.success;
  }, [entity, values]);

  const submit = useCallback(async (): Promise<FormRow<E> | null> => {
    if (!validator()) return null;
    const answer = await command.execute({ params: options.params, input: payloadOf(entity, values) });
    if (answer !== null && !options.initial) setValues(openingOf(fields) as FormValues<E>);

    return answer as FormRow<E> | null;
  }, [validator, command, options.params, options.initial, fields, values]);

  const refusals = command.error ? validationErrorsOf(command.error) : undefined;
  const shown = Object.keys(errors).length === 0 && refusals ? errorsByField<E>(refusals) : errors;

  const fieldsByName = useMemo(
    () => Object.fromEntries(fields.map((field) => [field.name, field])) as Partial<Record<FormFieldName<E>, FormField<FormFieldName<E>>>>,
    [fields],
  );

  return {
    fields,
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
    /** Non-validation failure of the last submit (unreachable host, conflict…). */
    error: command.error,
    valid: Object.keys(shown).length === 0,
  };
}
