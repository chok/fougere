import { Alert, useMediaQuery, type Theme } from '@mui/material';
import type { ReactElement } from 'react';
import {
  BulkDeleteWithConfirmButton, CreateButton, DatagridConfigurable, ExportButton, FilterButton, List, NullableBooleanInput, SearchInput, SelectColumnsButton, SelectInput, SimpleList, TopToolbar, useListContext, useRefresh, WrapperField,
} from 'react-admin';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';
import { useFieldValues } from './FieldValue.js';
import { ReferenceChoice } from './FormInput.js';
import { ActionButtons, RowMenu } from './RowActions.js';

export function ResourceList({ resource }: { resource: AdminResource }): ReactElement {
  const filters = useFilters(resource);
  const { title, primary, isPaged } = resource;

  return (
    <List
      title={resource.label}
      filters={filters}
      actions={<ListActions resource={resource} hasFilters={filters.length > 0} />}
      sort={isPaged && title !== primary ? { field: 'id', order: 'DESC' } : { field: 'id', order: 'ASC' }}
      perPage={25}
      error={<ListRefusal />}
      empty={false}
    >
      <Rows resource={resource} />
    </List>
  );
}

function ListActions({ resource, hasFilters }: { resource: AdminResource; hasFilters: boolean }): ReactElement {
  return (
    <TopToolbar>
      <ActionButtons actions={resource.pageActions} />
      {hasFilters && <FilterButton />}
      <SelectColumnsButton />
      {resource.serves('create') && <CreateButton />}
      <ExportButton />
    </TopToolbar>
  );
}

function Rows({ resource }: { resource: AdminResource }): ReactElement {
  const isNarrow = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'));
  const [title] = resource.defaultColumns;
  const compared = resource.columns.filter(({ name, render }) => name !== title && resource.defaultColumns.includes(name) && (render === 'text' || render === 'number')).map(({ name }) => name);
  const names = new Set(resource.defaultColumns);
  const ordered = [...resource.columns].sort((one, other) => rankOf(one.name) - rankOf(other.name));
  const values = useFieldValues(resource, ordered);
  const rowClick = resource.serves('findById') ? 'show' : resource.serves('update') ? 'edit' : false;

  function rankOf(name: string): number {
    const index = resource.defaultColumns.indexOf(name);

    return index === -1 ? names.size : index;
  }

  if (isNarrow) {
    return (
      <SimpleList
        rowClick={rowClick}
        primaryText={(row) => String(row[title!] ?? row.id)}
        secondaryText={(row) => compared.map((name) => row[name]).filter((value) => value !== null && value !== undefined && value !== '').slice(0, 2).join(' · ')}
        tertiaryText={() => <RowMenu resource={resource} />}
      />
    );
  }

  return (
    <DatagridConfigurable
      rowClick={rowClick}
      omit={resource.columns.map(({ name }) => name).filter((name) => !names.has(name))}
      bulkActionButtons={resource.serves('delete') ? <DeleteSelected /> : false}
      sx={{ '& .column-__actions': { textAlign: 'right', width: 48 } }}
    >
      {[...values, <WrapperField key="__actions" label=" " source="__actions" sortable={false}><RowMenu resource={resource} /></WrapperField>]}
    </DatagridConfigurable>
  );
}

/** Asks first, waits for the answer, and reads the list again: some may be gone and others refused. */
function DeleteSelected(): ReactElement {
  const refresh = useRefresh();
  const words = useWords();

  return (
    <BulkDeleteWithConfirmButton mutationMode="pessimistic" mutationOptions={{ onSettled: () => refresh() }}
      confirmContent={words('list.deleteWarning', 'They cannot be brought back.')} />
  );
}

function useFilters(resource: AdminResource): ReactElement[] {
  const { model } = useAdmin();
  const words = useWords();

  return resource.filters.flatMap((filter) => {
    const { name, label } = filter;
    switch (filter.kind) {
      case 'search': return [<SearchInput key={name} source={`${name}.contains`} alwaysOn placeholder={words('list.search', `Search by ${label.toLowerCase()}`, { field: label })} />];
      case 'select': return [<SelectInput key={name} source={name} label={label} alwaysOn choices={filter.options.map((id) => ({ id, name: String(id) }))} translateChoice={false} />];
      case 'boolean': return [<NullableBooleanInput key={name} source={name} label={label} />];
      case 'reference': return model.serves(filter.to) ? [<ReferenceChoice key={name} source={name} to={filter.to} title={model.find(filter.to).title} label={label} />] : [];
    }
  });
}

/** A list the app would not answer is no empty list. */
function ListRefusal(): ReactElement {
  const { error } = useListContext();
  const words = useWords();

  return <Alert severity="error" sx={{ mt: 2 }}>{words('list.refused', 'This list could not be read.')} {(error as Error | null)?.message}</Alert>;
}
