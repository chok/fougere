import { Box, Chip } from '@mui/material';
import { cloneElement, type ReactElement } from 'react';
import { BooleanField, DateField, FunctionField, NumberField, ReferenceField, TextField, useTranslate } from 'react-admin';
import type { TableColumn } from '@fougere/app/client';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin } from './AdminContext.js';

/** The values of a row, each under its label, for a table or a page to lay out. */
export function useFieldValues(resource: AdminResource, columns: readonly TableColumn[]): ReactElement[] {
  const { model, renderers } = useAdmin();
  const translate = useTranslate();

  return columns.map((column) => {
    const label = translate(column.labelKey, { _: column.label });
    const defaultRender = () => valueOf(column, label, model.serves(column.to ?? ''));
    const renderer = renderers.fields?.[`${resource.name}.${column.name}`];

    return cloneElement(renderer ? renderer({ resource, column, defaultRender }) : defaultRender(), { key: column.name });
  });
}

function valueOf({ name, render, to }: TableColumn, label: string, isServed: boolean): ReactElement {
  const common = { source: name, label, emptyText: '—' };
  if (to && isServed) return <ReferenceField {...common} reference={to} link="show" />;
  if (render === 'number') return <NumberField {...common} />;
  if (render === 'boolean') return <BooleanField {...common} />;
  if (render === 'date') return <DateField {...common} showTime />;
  if (render === 'json') return <FunctionField {...common} sortable={false} render={(row: Record<string, unknown>) => <Structured value={row[name]} />} />;

  return <TextField {...common} />;
}

/** A list as its values side by side, an object as JSON. */
export function Structured({ value }: { value: unknown }): ReactElement | null {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value) && value.every((one) => typeof one !== 'object')) {
    return <Box component="span" sx={{ display: 'inline-flex', flexWrap: 'wrap', gap: 0.5 }}>{value.map((one, index) => <Chip key={index} size="small" label={String(one)} />)}</Box>;
  }

  return <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(value, null, 2)}</Box>;
}
