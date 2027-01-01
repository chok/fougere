import { FougereError } from '@fougere/core/contract';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MoreIcon from '@mui/icons-material/MoreVert';
import {
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material';
import { useState, type MouseEvent, type ReactElement } from 'react';
import {
  Confirm,
  useDelete,
  useNotify,
  useRecordContext,
  useRedirect,
  useTranslate,
  type RaRecord,
} from 'react-admin';
import type { AdminAction } from '../resource/AdminAction.js';
import type { AdminResource } from '../resource/AdminResource.js';
import { ActionDialog } from './ActionDialog.js';
import { useWords } from './AdminContext.js';

/** What can be done to a row, behind one button at the end of its line. */
export function RowMenu({
  resource,
}: {
  resource: AdminResource;
  label?: string;
}): ReactElement | null {
  const row = useRecordContext();
  const redirect = useRedirect();
  const translate = useTranslate();
  const words = useWords();
  const [anchor, setAnchor] = useState<HTMLElement>();
  const [action, setAction] = useState<AdminAction>();
  const [isDeleting, setDeleting] = useState(false);
  const [canEdit, canDelete] = [resource.serves('update'), resource.serves('delete')];
  if (!row || (resource.rowActions.length === 0 && !canEdit && !canDelete)) return null;

  const choose = (then: () => void) => (event: MouseEvent) => {
    event.stopPropagation();
    setAnchor(undefined);
    then();
  };

  return (
    <Box component="span" onClick={(event: MouseEvent) => event.stopPropagation()}>
      <IconButton
        size="small"
        aria-label={words('row.actions', 'Actions')}
        onClick={(event) => {
          event.stopPropagation();
          setAnchor(event.currentTarget);
        }}
      >
        <MoreIcon fontSize="small" />
      </IconButton>
      <Menu
        open={anchor !== undefined}
        anchorEl={anchor}
        onClose={() => setAnchor(undefined)}
      >
        {resource.rowActions.map((one) => (
          <MenuItem key={one.name} onClick={choose(() => setAction(one))}>
            {one.label}
          </MenuItem>
        ))}
        {resource.rowActions.length > 0 && (canEdit || canDelete) && <Divider />}
        {canEdit && (
          <MenuItem onClick={choose(() => redirect('edit', resource.name, row.id))}>
            <ListItemIcon>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{translate('ra.action.edit')}</ListItemText>
          </MenuItem>
        )}
        {canDelete && (
          <MenuItem
            onClick={choose(() => setDeleting(true))}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon>
              <DeleteIcon fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText>{translate('ra.action.delete')}</ListItemText>
          </MenuItem>
        )}
      </Menu>
      {action && (
        <ActionDialog
          action={action}
          resource={resource}
          row={row}
          onClose={() => setAction(undefined)}
        />
      )}
      {isDeleting && (
        <DeleteDialog resource={resource} row={row} onClose={() => setDeleting(false)} />
      )}
    </Box>
  );
}

/** The same actions as buttons, at the top of the page of a row or of a list. */
export function ActionButtons({
  resource,
  actions,
}: {
  resource: AdminResource;
  actions: readonly AdminAction[];
}): ReactElement {
  const row = useRecordContext();
  const [action, setAction] = useState<AdminAction>();

  return (
    <>
      {actions.map((one) => (
        <Button
          key={one.name}
          size="small"
          variant="outlined"
          onClick={() => setAction(one)}
        >
          {one.label}
        </Button>
      ))}
      {action && (
        <ActionDialog
          action={action}
          resource={resource}
          row={row}
          onClose={() => setAction(undefined)}
        />
      )}
    </>
  );
}

export function DeleteDialog({
  resource,
  row,
  onClose,
}: {
  resource: AdminResource;
  row: RaRecord;
  onClose: () => void;
}): ReactElement {
  const [remove, { isPending }] = useDelete();
  const notify = useNotify();
  const redirect = useRedirect();
  const words = useWords();
  const title = resource.nameOf(row);

  const confirm = () =>
    remove(
      resource.name,
      { id: row.id, previousData: row },
      {
        onSuccess: () => {
          notify(words('row.deleted', `${title} is deleted`, { title }), {
            type: 'success',
          });
          onClose();
          redirect('list', resource.name);
        },
        onError: (failure) => {
          notify(FougereError.from(failure).message, { type: 'error' });
          onClose();
        },
      },
    );

  return (
    <Confirm
      isOpen
      loading={isPending}
      title={words('row.delete', `Delete ${title}?`, { title })}
      content={words('row.deleteWarning', 'It cannot be brought back.')}
      onConfirm={confirm}
      onClose={onClose}
      confirmColor="warning"
    />
  );
}
