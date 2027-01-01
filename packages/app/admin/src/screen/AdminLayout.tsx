import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import {
  AppBar,
  Layout,
  Menu,
  TitlePortal,
  useSidebarState,
  type LayoutProps,
} from 'react-admin';
import { FieldLabel } from '@fougere/app/client';
import { useAdmin, useWords } from './AdminContext.js';

function AdminBar(): ReactElement {
  const { title } = useAdmin();

  return (
    <AppBar
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      <Typography
        variant="h6"
        component="span"
        sx={{
          mr: 2,
          fontWeight: 650,
          whiteSpace: 'nowrap',
          display: { xs: 'none', sm: 'inline' },
        }}
      >
        {title}
      </Typography>
      <Box component="span" sx={{ flex: 1, color: 'text.secondary' }}>
        <TitlePortal />
      </Box>
    </AppBar>
  );
}

/** The resources of each frond hang from its name; one alone has nothing to be told apart from. */
function AdminMenu(): ReactElement {
  const { model } = useAdmin();
  const words = useWords();
  const [isOpen] = useSidebarState();
  const fronds = model
    .byFrond()
    .map(
      ([frond, resources]) =>
        [frond, resources.filter((resource) => resource.serves('list'))] as const,
    );
  const isApart = fronds.length > 1 && isOpen;

  return (
    <Menu>
      <Menu.DashboardItem primaryText={words('home.title', 'Home')} />
      {fronds.map(([frond, resources]) =>
        isApart ? (
          <Box
            key={frond}
            component="section"
            aria-label={FieldLabel.words(frond)}
            sx={{ mt: 2.5, ml: 2.5 }}
          >
            <Typography
              component="h2"
              noWrap
              sx={{ mb: 0.5, fontSize: 14, fontWeight: 650 }}
            >
              {FieldLabel.words(frond)}
            </Typography>
            <Box sx={LINE}>
              {resources.map(({ name, plural }) => (
                <Menu.Item key={name} to={`/${name}`} primaryText={plural} />
              ))}
            </Box>
          </Box>
        ) : (
          resources.map(({ name }) => <Menu.ResourceItem key={name} name={name} />)
        ),
      )}
    </Menu>
  );
}

/** A thin line down the resources of a frond, green beside the one that is open. */
const LINE = {
  borderLeft: 1,
  borderColor: 'divider',
  '& .MuiMenuItem-root': {
    ml: '-1px',
    py: 0.5,
    pl: 1.75,
    borderLeft: 2,
    borderColor: 'transparent',
  },
  '& .RaMenuItemLink-active': {
    borderColor: 'primary.main',
    color: 'primary.main',
    fontWeight: 600,
  },
} as const;

export function AdminLayout(props: LayoutProps): ReactElement {
  return <Layout {...props} appBar={AdminBar} menu={AdminMenu} />;
}
