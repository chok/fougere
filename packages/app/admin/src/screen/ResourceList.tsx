import { Alert, Box, useMediaQuery, type Theme } from '@mui/material';
import type { ReactElement } from 'react';
import {
  BulkDeleteWithConfirmButton,
  CreateButton,
  DatagridConfigurable,
  ExportButton,
  FilterButton,
  List,
  NullableBooleanInput,
  SearchInput,
  SelectColumnsButton,
  SelectInput,
  SimpleList,
  TopToolbar,
  useListContext,
  useRefresh,
  WrapperField,
  type RaRecord,
} from 'react-admin';
import { FieldLabel } from '@fougere/app/client';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';
import { useFieldValues } from './FieldValue.js';
import { ReferenceChoice } from './FormInput.js';
import { PageTitle } from './PageTitle.js';
import { ActionButtons, RowMenu } from './RowActions.js';

export function ResourceList({ resource }: { resource: AdminResource }): ReactElement {
  const filters = useFilters(resource);

  return (
    <List
      title={<PageTitle resource={resource} />}
      filters={filters}
      actions={
        <ListActions
          resource={resource}
          hasFilters={filters.some(
            ({ props }) => !(props as { alwaysOn?: boolean }).alwaysOn,
          )}
        />
      }
      sort={resource.list.order()}
      perPage={25}
      error={<ListRefusal />}
      empty={false}
    >
      <Rows resource={resource} />
    </List>
  );
}

function ListActions({
  resource,
  hasFilters,
}: {
  resource: AdminResource;
  hasFilters: boolean;
}): ReactElement {
  return (
    <TopToolbar>
      <ActionButtons resource={resource} actions={resource.pageActions} />
      {hasFilters && <FilterButton />}
      <SelectColumnsButton />
      {resource.serves('create') && <CreateButton />}
      <ExportButton />
    </TopToolbar>
  );
}

function Rows({ resource }: { resource: AdminResource }): ReactElement {
  const isNarrow = useIsNarrow();
  const { list } = resource;
  const values = useFieldValues(resource, [...list.main, ...list.extra()]);
  const rowClick = resource.serves('findById')
    ? 'show'
    : resource.serves('update')
      ? 'edit'
      : false;

  if (isNarrow) {
    return (
      <SimpleList
        rowClick={rowClick}
        primaryText={(row) => <NarrowRow resource={resource} row={row} />}
        rightIcon={(row) => <RowMenu resource={resource} label={String(row.id)} />}
      />
    );
  }

  return (
    <DatagridConfigurable
      rowClick={rowClick}
      omit={list.extra().map(({ name }) => name)}
      bulkActionButtons={resource.serves('delete') ? <DeleteSelected /> : false}
      sx={{ '& .column-__actions': { textAlign: 'right', width: 48 } }}
    >
      {[
        ...values,
        <WrapperField key="__actions" label=" " source="__actions" sortable={false}>
          <RowMenu resource={resource} />
        </WrapperField>,
      ]}
    </DatagridConfigurable>
  );
}

/** A row on a phone: its name over whose it is, how much over where it stands. */
function NarrowRow({
  resource,
  row,
}: {
  resource: AdminResource;
  row: RaRecord;
}): ReactElement {
  const { headline } = resource.list;
  const owner = useFieldValues(
    resource,
    headline.filter(({ to }) => to !== undefined),
  );
  const state = useFieldValues(
    resource,
    headline.filter(({ to }) => to === undefined),
  );

  return (
    <Box
      component="span"
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 2,
        '& a': { pointerEvents: 'none', color: 'text.secondary', textDecoration: 'none' },
      }}
    >
      <Box component="span" sx={{ minWidth: 0 }}>
        <Box component="strong" sx={{ display: 'block' }}>
          {resource.nameOf(row)}
        </Box>
        {owner}
      </Box>
      <Box
        component="span"
        sx={{
          display: 'flex',
          flexDirection: 'column-reverse',
          alignItems: 'flex-end',
          gap: 0.5,
        }}
      >
        {state}
      </Box>
    </Box>
  );
}

/** Asks first, waits for the answer, and reads the list again: some may be gone and others refused. */
function DeleteSelected(): ReactElement {
  const refresh = useRefresh();
  const words = useWords();

  return (
    <BulkDeleteWithConfirmButton
      mutationMode="pessimistic"
      mutationOptions={{ onSettled: () => refresh() }}
      confirmContent={words('list.deleteWarning', 'They cannot be brought back.')}
    />
  );
}

/** A phone, where the search stays and the other filters wait behind their button. */
function useIsNarrow(): boolean {
  return useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'));
}

function useFilters(resource: AdminResource): ReactElement[] {
  const { model } = useAdmin();
  const words = useWords();
  const isWide = !useIsNarrow();

  return resource.filters.flatMap((filter) => {
    const { name, label } = filter;
    switch (filter.kind) {
      case 'search':
        return [
          <SearchInput
            key={name}
            source={`${name}.contains`}
            alwaysOn
            placeholder={words('list.search', `Search by ${label.toLowerCase()}`, {
              field: label,
            })}
          />,
        ];
      case 'select':
        return [
          <SelectInput
            key={name}
            source={name}
            label={label}
            alwaysOn={isWide}
            choices={filter.options.map((id) => ({
              id,
              name: FieldLabel.words(String(id)),
            }))}
            translateChoice={false}
          />,
        ];
      case 'boolean':
        return [<NullableBooleanInput key={name} source={name} label={label} />];
      case 'reference':
        return model.serves(filter.to)
          ? [
              <ReferenceChoice
                key={name}
                source={name}
                to={filter.to}
                title={model.find(filter.to).choiceField()}
                label={label}
                alwaysOn={isWide}
              />,
            ]
          : [];
    }
  });
}

/** A list the app would not answer is no empty list. */
function ListRefusal(): ReactElement {
  const { error } = useListContext();
  const words = useWords();

  return (
    <Alert severity="error" sx={{ mt: 2 }}>
      {words('list.refused', 'This list could not be read.')} {error?.message}
    </Alert>
  );
}
