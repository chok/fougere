import { Box, Chip } from '@mui/material';
import { cloneElement, type ReactElement } from 'react';
import {
  BooleanField,
  FunctionField,
  NumberField,
  ReferenceField,
  TextField,
  useTranslate,
} from 'react-admin';
import { FieldLabel } from '@fougere/app/client';
import type { AdminColumn } from '../resource/AdminColumn.js';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin } from './AdminContext.js';

/** The values of a row, each under its label, for a table or a page to lay out. */
export function useFieldValues(
  resource: AdminResource,
  columns: readonly AdminColumn[],
): ReactElement[] {
  const { model, renderers } = useAdmin();
  const translate = useTranslate();

  return columns.map((column) => {
    const label = translate(column.labelKey, { _: column.label });
    const defaultRender = () => valueOf(column, label, model.serves(column.to ?? ''));
    const renderer = renderers.fields?.[`${resource.name}.${column.name}`];

    return cloneElement(
      renderer ? renderer({ resource, column, defaultRender }) : defaultRender(),
      { key: column.name },
    );
  });
}

function valueOf(
  { name, render, to, type }: AdminColumn,
  label: string,
  isServed: boolean,
): ReactElement {
  const common = { source: name, label, emptyText: '—' };
  if (to && isServed)
    return <ReferenceField {...common} reference={to} link="show" sortable={false} />;
  if (render === 'number')
    return <NumberField {...common} options={type === 'integer' ? undefined : AMOUNT} />;
  if (render === 'boolean') return <BooleanField {...common} />;
  if (render === 'date')
    return (
      <FunctionField {...common} render={(row: Row) => <Instant value={row[name]} />} />
    );
  if (render === 'json')
    return (
      <FunctionField
        {...common}
        sortable={false}
        render={(row: Row) => <Structured value={row[name]} />}
      />
    );
  if (type === 'choice')
    return (
      <FunctionField {...common} render={(row: Row) => <Choice value={row[name]} />} />
    );

  return <TextField {...common} />;
}

type Row = Record<string, unknown>;

/** So the figures of a column line up. */
const AMOUNT: Intl.NumberFormatOptions = { minimumFractionDigits: 2 };

/** One value among some, in words. */
export function Choice({ value }: { value: unknown }): ReactElement | null {
  return value === null || value === undefined ? null : (
    <Chip size="small" label={FieldLabel.words(String(value))} />
  );
}

/** A day where only a day was written, a day and its minute otherwise. */
export function Instant({ value }: { value: unknown }): ReactElement {
  const instant = new Date(value as string | Date);
  if (value === null || value === undefined || Number.isNaN(instant.getTime()))
    return <>—</>;
  const isDay = instant.getTime() % 86_400_000 === 0;

  return (
    <time dateTime={instant.toISOString()}>
      {isDay
        ? instant.toLocaleDateString(undefined, { timeZone: 'UTC' })
        : instant.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
    </time>
  );
}

/** A list as its values side by side, an object as JSON. */
export function Structured({ value }: { value: unknown }): ReactElement | null {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value) && value.every((one) => typeof one !== 'object')) {
    return (
      <Box component="span" sx={{ display: 'inline-flex', flexWrap: 'wrap', gap: 0.5 }}>
        {value.map((one, index) => (
          <Chip key={index} size="small" label={String(one)} />
        ))}
      </Box>
    );
  }

  return (
    <Box
      component="pre"
      sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
    >
      {JSON.stringify(value, null, 2)}
    </Box>
  );
}
