import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import { useState, type ReactElement } from 'react';
import {
  Form,
  useAuthProvider,
  useNotify,
  useRefresh,
  useTranslate,
  type RaRecord,
} from 'react-admin';
import { EntityForm } from '@fougere/app/client';
import { FougereError, validationErrorsOf } from '@fougere/core/contract';
import type { AdminAction } from '../resource/AdminAction.js';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';
import { Structured } from './FieldValue.js';
import { FormInput } from './FormInput.js';
import { RowHeadline } from './RowHeadline.js';

/** What an action asks, what it refused and what it answered, in one place; it closes alone when there is nothing to read. */
export function ActionDialog({
  action,
  resource,
  row,
  onClose,
}: {
  action: AdminAction;
  resource: AdminResource;
  row?: RaRecord;
  onClose: () => void;
}): ReactElement {
  const { client } = useAdmin();
  const translate = useTranslate();
  const words = useWords();
  const authProvider = useAuthProvider();
  const notify = useNotify();
  const refresh = useRefresh();
  const [isRunning, setRunning] = useState(false);
  const [refusal, setRefusal] = useState<string>();
  const [answer, setAnswer] = useState<{ value: unknown }>();

  /** What the fields open on, in place of the row around the dialog, which the form would take as its own. */
  const [opening] = useState(() =>
    Object.fromEntries(
      action.fields.flatMap(({ name, default: value }) =>
        value === undefined ? [] : [[name, value]],
      ),
    ),
  );

  const run = async (values: Record<string, unknown>): Promise<object | void> => {
    setRunning(true);
    setRefusal(undefined);
    try {
      const value = await action.run(client, values, row?.id);
      refresh();
      if (isWorthReading(value, row)) return setAnswer({ value });

      notify(words('action.done', `${action.label}: done`, { action: action.label }), {
        type: 'success',
      });
      onClose();
    } catch (failure) {
      const refusals = validationErrorsOf(failure);
      if (
        refusals &&
        refusals.some(({ path }) => action.fields.some(({ name }) => name === path[0]))
      )
        return EntityForm.errorsByField(refusals);
      setRefusal(FougereError.from(failure).message);
      await authProvider?.checkError(failure);
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <Form onSubmit={run} record={opening}>
        <DialogTitle>{action.label}</DialogTitle>
        <DialogContent>
          {answer ? (
            <Structured
              value={typeof answer.value === 'object' ? answer.value : [answer.value]}
            />
          ) : (
            <>
              {row && <RowHeadline resource={resource} row={row} isCompact />}
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {action.confirm ?? action.description}
              </Typography>
              {action.fields.map((field) => (
                <FormInput
                  key={field.name}
                  field={field}
                  label={translate(field.labelKey, { _: field.label })}
                  isLong={action.isLong(field)}
                />
              ))}
            </>
          )}
          {refusal && <Alert severity="error">{refusal}</Alert>}
        </DialogContent>
        <DialogActions>
          {answer ? (
            <Button onClick={onClose}>
              {translate('ra.action.close', { _: 'Close' })}
            </Button>
          ) : (
            <>
              <Button onClick={onClose}>
                {translate('ra.action.cancel', { _: 'Cancel' })}
              </Button>
              <Button type="submit" variant="contained" disabled={isRunning}>
                {action.label}
              </Button>
            </>
          )}
        </DialogActions>
      </Form>
    </Dialog>
  );
}

/** Nothing, a yes and the row it was about say no more than the screen does. */
function isWorthReading(value: unknown, row: RaRecord | undefined): boolean {
  if (value === null || value === undefined || value === true) return false;

  return !(
    row &&
    typeof value === 'object' &&
    Object.keys(value).some((name) => (value as Record<string, unknown>)[name] === row.id)
  );
}
