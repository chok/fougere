import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { RecordContextProvider, type RaRecord } from 'react-admin';
import type { AdminResource } from '../resource/AdminResource.js';
import { useFieldValues } from './FieldValue.js';

/** Which row it is, whose, where it stands and how much: what one looks for before the rest. */
export function RowHeadline({
  resource,
  row,
  isCompact = false,
}: {
  resource: AdminResource;
  row: RaRecord;
  isCompact?: boolean;
}): ReactElement {
  const { headline } = resource.page;
  const values = useFieldValues(resource, headline);

  return (
    <RecordContextProvider value={row}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2.5,
          rowGap: 0.5,
          ...(isCompact && { p: 1.5, mb: 2, borderRadius: 1, bgcolor: 'action.hover' }),
        }}
      >
        <Typography
          variant={isCompact ? 'subtitle1' : 'h5'}
          component={isCompact ? 'span' : 'h2'}
          sx={{ fontWeight: 650 }}
        >
          {resource.nameOf(row)}
        </Typography>
        {headline.map((column, index) =>
          column.isAmount() ? (
            <Amount key={column.name} label={column.label} size={isCompact ? 15 : 20}>
              {values[index]!}
            </Amount>
          ) : (
            <span key={column.name}>{values[index]}</span>
          ),
        )}
      </Box>
    </RecordContextProvider>
  );
}

function Amount({
  label,
  size,
  children,
}: {
  label: string;
  size: number;
  children: ReactElement;
}): ReactElement {
  return (
    <Box
      component="span"
      sx={{ '& .MuiTypography-root:last-child': { fontSize: size, fontWeight: 600 } }}
    >
      <Typography component="span" variant="body2" color="text.secondary" sx={{ mr: 1 }}>
        {label}
      </Typography>
      {children}
    </Box>
  );
}
