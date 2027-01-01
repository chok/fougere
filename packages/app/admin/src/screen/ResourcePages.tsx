import { Box, Button, Card, Typography } from '@mui/material';
import { useState, type ReactElement } from 'react';
import {
  Create,
  Datagrid,
  Edit,
  EditButton,
  Labeled,
  Pagination,
  ReferenceManyField,
  SaveButton,
  Show,
  SimpleForm,
  Toolbar,
  useCreatePath,
  useRecordContext,
  useTranslate,
} from 'react-admin';
import { Link, useLocation } from 'react-router-dom';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';
import { useFieldValues } from './FieldValue.js';
import { useFormInputs } from './FormInput.js';
import { PageTitle } from './PageTitle.js';
import { ActionButtons, DeleteDialog } from './RowActions.js';
import { RowHeadline } from './RowHeadline.js';

/** One row: what it is and what can be done to it, its fields, then the rows that name it. */
export function ResourceShow({ resource }: { resource: AdminResource }): ReactElement {
  const { model } = useAdmin();
  const values = useFieldValues(resource, resource.page.details());

  return (
    <Show title={<PageTitle resource={resource} />} actions={false} component="div">
      <>
        <ShowHeader resource={resource} />
        {values.length > 0 && (
          <Card
            sx={{
              p: 2,
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            }}
          >
            {values.map((value) => (
              <Labeled
                key={value.key}
                label={(value.props as { label: string }).label}
                sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
              >
                {value}
              </Labeled>
            ))}
          </Card>
        )}
        {model.relatedTo(resource).map((related) => (
          <RelatedRows
            key={`${related.resource.name}.${related.target}`}
            parent={resource}
            {...related}
          />
        ))}
        <Identifier />
      </>
    </Show>
  );
}

function ShowHeader({ resource }: { resource: AdminResource }): ReactElement | null {
  const row = useRecordContext();
  const translate = useTranslate();
  const [isDeleting, setDeleting] = useState(false);
  if (!row) return null;

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        my: 2,
      }}
    >
      <RowHeadline resource={resource} row={row} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <ActionButtons resource={resource} actions={resource.rowActions} />
        {resource.serves('update') && <EditButton />}
        {resource.serves('delete') && (
          <Button size="small" color="error" onClick={() => setDeleting(true)}>
            {translate('ra.action.delete')}
          </Button>
        )}
      </Box>
      {isDeleting && (
        <DeleteDialog resource={resource} row={row} onClose={() => setDeleting(false)} />
      )}
    </Box>
  );
}

/** What a log or a colleague names the row by. */
function Identifier(): ReactElement | null {
  const row = useRecordContext();
  const words = useWords();
  const [isCopied, setCopied] = useState(false);
  if (!row) return null;

  return (
    <Typography
      variant="body2"
      color="text.secondary"
      sx={{ mt: 2, overflowWrap: 'anywhere' }}
    >
      Id {String(row.id)}{' '}
      <Button
        size="small"
        onClick={() => {
          void navigator.clipboard.writeText(String(row.id)).then(() => setCopied(true));
        }}
      >
        {isCopied ? words('row.copied', 'Copied') : words('row.copy', 'Copy')}
      </Button>
    </Typography>
  );
}

/** The orders of a customer, under the customer. */
function RelatedRows({
  parent,
  resource,
  target,
}: {
  parent: AdminResource;
  resource: AdminResource;
  target: string;
}): ReactElement {
  const row = useRecordContext();
  const path = useCreatePath();
  const words = useWords();
  const values = useFieldValues(
    resource,
    resource.list.main.filter(({ name }) => name !== target).slice(0, 5),
  );

  return (
    <Box sx={{ mt: 3 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 1,
        }}
      >
        <Typography variant="h6" component="h3">
          {resource.plural}
        </Typography>
        {row && resource.createForm && (
          <Button
            size="small"
            component={Link}
            to={path({ resource: resource.name, type: 'create' })}
            state={{
              record: { [target]: row.id },
              parent: path({ resource: parent.name, type: 'show', id: row.id }),
            }}
          >
            {words('related.add', `Add: ${resource.label}`, { label: resource.label })}
          </Button>
        )}
      </Box>
      <Card sx={{ overflowX: 'auto' }}>
        <ReferenceManyField
          reference={resource.name}
          target={target}
          perPage={10}
          sort={resource.list.order()}
          pagination={<Pagination rowsPerPageOptions={[]} />}
        >
          <Datagrid
            bulkActionButtons={false}
            rowClick={resource.serves('findById') ? 'show' : false}
          >
            {values}
          </Datagrid>
        </ReferenceManyField>
      </Card>
    </Box>
  );
}

/** A row added from another goes back to it. */
export function ResourceCreate({ resource }: { resource: AdminResource }): ReactElement {
  const inputs = useFormInputs(resource.createForm!, resource);
  const { parent } = (useLocation().state ?? {}) as { parent?: string };

  return (
    <Create
      title={<PageTitle resource={resource} />}
      redirect={
        parent
          ? () => parent.replace(/^\//, '')
          : resource.serves('findById')
            ? 'show'
            : 'list'
      }
    >
      <SimpleForm sx={{ maxWidth: 640 }} warnWhenUnsavedChanges>
        {inputs}
      </SimpleForm>
    </Create>
  );
}

export function ResourceEdit({ resource }: { resource: AdminResource }): ReactElement {
  const inputs = useFormInputs(resource.updateForm!, resource, { isEdited: true });

  return (
    <Edit
      mutationMode="pessimistic"
      title={<PageTitle resource={resource} />}
      redirect={resource.serves('findById') ? 'show' : 'list'}
    >
      <SimpleForm
        sx={{ maxWidth: 640 }}
        warnWhenUnsavedChanges
        toolbar={
          <Toolbar>
            <SaveButton />
          </Toolbar>
        }
      >
        {inputs}
      </SimpleForm>
    </Edit>
  );
}
