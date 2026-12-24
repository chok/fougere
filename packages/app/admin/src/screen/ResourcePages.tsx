import { Box, Button, Card, Typography } from '@mui/material';
import { useState, type ReactElement } from 'react';
import {
  Create, Datagrid, Edit, EditButton, Pagination, ReferenceManyField, SaveButton, Show, SimpleForm, SimpleShowLayout, Toolbar, TopToolbar, useRecordContext, useTranslate,
} from 'react-admin';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin } from './AdminContext.js';
import { useFieldValues } from './FieldValue.js';
import { useFormInputs } from './FormInput.js';
import { ActionButtons, DeleteDialog } from './RowActions.js';

/** One row: its fields, what can be done to it, and the rows that name it. */
export function ResourceShow({ resource }: { resource: AdminResource }): ReactElement {
  const { model } = useAdmin();
  const values = useFieldValues(resource, resource.details);

  return (
    <Show title={<RowTitle resource={resource} />} actions={<ShowActions resource={resource} />} component="div">
      <>
        <Card><SimpleShowLayout>{values}</SimpleShowLayout></Card>
        {model.relatedTo(resource).map((related) => <RelatedRows key={`${related.resource.name}.${related.target}`} {...related} />)}
      </>
    </Show>
  );
}

function RowTitle({ resource }: { resource: AdminResource }): ReactElement {
  const row = useRecordContext();

  return <span>{resource.label} {row ? String(row[resource.title] ?? row.id) : ''}</span>;
}

function ShowActions({ resource }: { resource: AdminResource }): ReactElement {
  const row = useRecordContext();
  const translate = useTranslate();
  const [isDeleting, setDeleting] = useState(false);

  return (
    <TopToolbar>
      <ActionButtons actions={resource.rowActions} />
      {resource.serves('update') && <EditButton />}
      {resource.serves('delete') && <Button size="small" color="error" onClick={() => setDeleting(true)}>{translate('ra.action.delete')}</Button>}
      {isDeleting && row && <DeleteDialog resource={resource} row={row} onClose={() => setDeleting(false)} />}
    </TopToolbar>
  );
}

/** The orders of a customer, under the customer. */
function RelatedRows({ resource, target }: { resource: AdminResource; target: string }): ReactElement {
  const columns = resource.columns.filter(({ name }) => name !== target && resource.defaultColumns.includes(name)).slice(0, 5);
  const values = useFieldValues(resource, columns);

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>{resource.label}</Typography>
      <Card>
        <ReferenceManyField reference={resource.name} target={target} perPage={10} sort={{ field: 'id', order: 'DESC' }} pagination={<Pagination rowsPerPageOptions={[]} />}>
          <Datagrid bulkActionButtons={false} rowClick={resource.serves('findById') ? 'show' : false}>{values}</Datagrid>
        </ReferenceManyField>
      </Card>
    </Box>
  );
}

export function ResourceCreate({ resource }: { resource: AdminResource }): ReactElement {
  const inputs = useFormInputs(resource.createForm!, resource);

  return <Create redirect={resource.serves('findById') ? 'show' : 'list'}><SimpleForm sx={{ maxWidth: 640 }}>{inputs}</SimpleForm></Create>;
}

export function ResourceEdit({ resource }: { resource: AdminResource }): ReactElement {
  const inputs = useFormInputs(resource.updateForm!, resource, { isEdited: true });

  return (
    <Edit mutationMode="pessimistic" title={<RowTitle resource={resource} />} redirect={resource.serves('findById') ? 'show' : 'list'}>
      <SimpleForm sx={{ maxWidth: 640 }} toolbar={<Toolbar><SaveButton /></Toolbar>}>{inputs}</SimpleForm>
    </Edit>
  );
}
