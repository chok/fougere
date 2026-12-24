import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { RecordContextProvider, type RaRecord } from 'react-admin';
import type { AdminResource } from '../resource/AdminResource.js';
import { useFieldValues } from './FieldValue.js';

/** Which row it is, whose, where it stands and how much: what one looks for before the rest. */
export function RowHeadline({ resource, row, isRecalled = false }: { resource: AdminResource; row: RaRecord; isRecalled?: boolean }): ReactElement {
  const values = useFieldValues(resource, resource.headline);

  return (
    <RecordContextProvider value={row}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2.5, rowGap: 0.5, ...(isRecalled && { p: 1.5, mb: 2, borderRadius: 1, bgcolor: 'action.hover' }) }}>
        <Typography variant={isRecalled ? 'subtitle1' : 'h5'} component={isRecalled ? 'span' : 'h2'} sx={{ fontWeight: 650 }}>{String(row[resource.title] ?? row.id)}</Typography>
        {values.map((value, index) => (
          <Box key={value.key} component="span" sx={{ ...(resource.headline[index]!.render === 'number' && { fontSize: isRecalled ? 15 : 20, '& *': { fontSize: 'inherit' }, fontWeight: 600 }) }}>
            {resource.headline[index]!.render === 'number' && <Typography component="span" color="text.secondary" sx={{ mr: 1, fontSize: '13px !important' }}>{resource.headline[index]!.label}</Typography>}
            {value}
          </Box>
        ))}
      </Box>
    </RecordContextProvider>
  );
}
