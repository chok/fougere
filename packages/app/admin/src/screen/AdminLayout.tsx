import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { AppBar, Layout, Menu, TitlePortal, type LayoutProps } from 'react-admin';
import { FieldLabel } from '@fougere/app/client';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';

function AdminBar(): ReactElement {
  const { title } = useAdmin();

  return (
    <AppBar color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="h6" component="span" sx={{ mr: 2, fontWeight: 650, whiteSpace: 'nowrap', display: { xs: 'none', sm: 'inline' } }}>{title}</Typography>
      <Box component="span" sx={{ flex: 1, color: 'text.secondary' }}><TitlePortal /></Box>
    </AppBar>
  );
}

/** Each frond is a block of its own, under its name; one alone has nothing to be told apart from. */
function AdminMenu(): ReactElement {
  const { model } = useAdmin();
  const words = useWords();
  const fronds = model.byFrond();
  const itemsOf = (resources: readonly AdminResource[]) => resources.filter((resource) => resource.serves('list')).map(({ name }) => <Menu.ResourceItem key={name} name={name} />);

  return (
    <Menu>
      <Menu.DashboardItem primaryText={words('home.title', 'Home')} />
      {fronds.length > 1
        ? fronds.map(([frond, resources]) => (
          <Box key={frond} component="section" aria-label={FieldLabel.words(frond)} sx={FROND_BLOCK}>
            <Typography component="h2" sx={FROND_NAME}>{FieldLabel.words(frond)}</Typography>
            {itemsOf(resources)}
          </Box>
        ))
        : fronds.flatMap(([, resources]) => itemsOf(resources))}
    </Menu>
  );
}

const FROND_BLOCK = { mx: 1, mt: 1.5, pb: 0.5, border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'background.paper', overflow: 'hidden' } as const;

const FROND_NAME = { px: 1.5, py: 0.75, borderBottom: 1, borderColor: 'divider', bgcolor: 'action.selected', fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' } as const;

export function AdminLayout(props: LayoutProps): ReactElement {
  return <Layout {...props} appBar={AdminBar} menu={AdminMenu} />;
}
