import { Box, Card } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

/** The whole page, before anyone is let in. */
export function SignInPage({ children }: { children: ReactNode }): ReactElement {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 360 }}>{children}</Card>
    </Box>
  );
}
