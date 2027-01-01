import { cloneElement, type ReactElement } from 'react';
import {
  AutocompleteInput,
  BooleanInput,
  DateTimeInput,
  NumberInput,
  ReferenceInput,
  SelectInput,
  TextArrayInput,
  TextInput,
  useTranslate,
} from 'react-admin';
import { Choices, FieldLabel, type FormField } from '@fougere/app/client';
import type { AdminForm } from '../resource/AdminForm.js';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';

/** The inputs a form asks for, each with the sentence its field declares under it. */
export function useFormInputs(
  form: AdminForm,
  resource: AdminResource,
  { isEdited = false } = {},
): ReactElement[] {
  const { renderers } = useAdmin();
  const words = useWords();
  const translate = useTranslate();

  const concealed = words(
    'form.concealed',
    'Its value is not shown. What you write here replaces it.',
  );

  return form.fields.map((read) => {
    const field =
      isEdited && form.isConcealed(read)
        ? {
            ...read,
            description: [read.description, concealed].filter(Boolean).join(' '),
          }
        : read;
    const label = translate(field.labelKey, { _: field.label });
    const defaultRender = () => (
      <FormInput field={field} label={label} isLong={form.isLong(field)} />
    );
    const renderer = renderers.inputs?.[`${resource.name}.${field.name}`];

    return cloneElement(
      renderer ? renderer({ resource, field, defaultRender }) : defaultRender(),
      { key: field.name },
    );
  });
}

export function FormInput({
  field,
  label,
  isLong,
}: {
  field: FormField;
  label: string;
  isLong: boolean;
}): ReactElement {
  const { control, name, required, description, options, reference, attrs } = field;
  const common = {
    source: name,
    label,
    isRequired: required,
    helperText: description ?? (false as const),
    defaultValue: field.default,
  };
  if (field.list)
    return (
      <TextArrayInput
        {...common}
        defaultValue={field.default as string[] | undefined}
        fullWidth
      />
    );
  if (reference)
    return (
      <ReferenceChoice
        source={name}
        to={reference.to}
        title={reference.label}
        label={label}
        isRequired={required}
        helperText={common.helperText}
      />
    );
  if (control === 'select')
    return (
      <SelectInput
        {...common}
        choices={(options ?? []).map((id) => ({
          id,
          name: FieldLabel.words(String(id)),
        }))}
        translateChoice={false}
      />
    );
  if (control === 'number')
    return <NumberInput {...common} min={attrs?.min} max={attrs?.max} />;
  if (control === 'boolean') return <BooleanInput {...common} />;
  if (control === 'date') return <DateTimeInput {...common} />;

  return (
    <TextInput
      {...common}
      type={control}
      multiline={isLong}
      minRows={isLong ? 4 : undefined}
      slotProps={{ htmlInput: { maxLength: attrs?.maxLength } }}
    />
  );
}

/** A row of another resource, searched by its name. */
export function ReferenceChoice({
  source,
  to,
  title,
  ...input
}: {
  source: string;
  to: string;
  title: string;
  label: string;
  isRequired?: boolean;
  helperText?: string | false;
  alwaysOn?: boolean;
}): ReactElement {
  return (
    <ReferenceInput
      source={source}
      reference={to}
      perPage={Choices.LIMIT}
      sort={{ field: title, order: 'ASC' }}
    >
      <AutocompleteInput
        {...input}
        optionText={title}
        filterToQuery={(text: string) => (text ? { [title]: { contains: text } } : {})}
      />
    </ReferenceInput>
  );
}
