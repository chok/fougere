import { Box, ListSubheader, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { AppBar, Layout, Menu, TitlePortal, type LayoutProps } from 'react-admin';
import { FieldLabel } from '@fougere/app/client';
import { useAdmin, useWords } from './AdminContext.js';

function AdminBar(): ReactElement {
  const { title } = useAdmin();

  return (
    <AppBar color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="h6" component="span" sx={{ mr: 2, fontWeight: 650 }}>{title}</Typography>
      <Box component="span" sx={{ flex: 1, color: 'text.secondary' }}><TitlePortal /></Box>
    </AppBar>
  );
}

/** The resources under the frond that holds them, when there are several to tell apart. */
function AdminMenu(): ReactElement {
  const { model } = useAdmin();
  const words = useWords();
  const fronds = model.byFrond();

  return (
    <Menu>
      <Menu.DashboardItem primaryText={words('home.title', 'Home')} />
      {fronds.map(([frond, resources]) => [
        fronds.length > 1 ? <ListSubheader key={frond} disableSticky sx={{ bgcolor: 'transparent', lineHeight: 3 }}>{FieldLabel.words(frond)}</ListSubheader> : null,
        ...resources.filter((resource) => resource.serves('list')).map(({ name }) => <Menu.ResourceItem key={name} name={name} />),
      ])}
    </Menu>
  );
}

export function AdminLayout(props: LayoutProps): ReactElement {
  return <Layout {...props} appBar={AdminBar} menu={AdminMenu} />;
}
