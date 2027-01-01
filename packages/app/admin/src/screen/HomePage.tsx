import { Card, CardActionArea, Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { Title, useCreatePath, useGetList } from 'react-admin';
import { Link } from 'react-router-dom';
import { FieldLabel } from '@fougere/app/client';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin, useWords } from './AdminContext.js';

/** What the app holds: every resource, by frond, and how many rows each has. */
export function HomePage(): ReactElement {
  const { model } = useAdmin();
  const words = useWords();
  const fronds = model.byFrond();

  return (
    <Box sx={{ maxWidth: 960, py: 2 }}>
      <Title title={words('home.title', 'Home')} />
      {fronds.length === 0 && (
        <Typography color="text.secondary">
          {words(
            'home.empty',
            'This app serves no rows yet: an entity shows here once a handler lists it.',
          )}
        </Typography>
      )}
      {fronds.map(([frond, resources]) => (
        <Box
          key={frond}
          component="section"
          aria-label={FieldLabel.words(frond)}
          sx={{ mb: 5 }}
        >
          {fronds.length > 1 && (
            <Typography
              component="h2"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                mb: 1.5,
                fontSize: 17,
                fontWeight: 650,
                '&::after': {
                  content: '""',
                  flex: 1,
                  borderTop: 1,
                  borderColor: 'divider',
                },
              }}
            >
              {FieldLabel.words(frond)}
            </Typography>
          )}
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            }}
          >
            {resources
              .filter((resource) => resource.serves('list'))
              .map((resource) => (
                <ResourceCard key={resource.name} resource={resource} />
              ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function ResourceCard({ resource }: { resource: AdminResource }): ReactElement {
  const path = useCreatePath();
  const words = useWords();
  const { total, error, isPending } = useGetList(
    resource.name,
    { pagination: { page: 1, perPage: 1 }, sort: { field: 'id', order: 'ASC' } },
    { retry: false },
  );

  return (
    <Card>
      <CardActionArea
        component={Link}
        to={path({ resource: resource.name, type: 'list' })}
        sx={{ p: 2 }}
      >
        <Typography variant="body2" color="text.secondary">
          {resource.plural}
        </Typography>
        {error ? (
          <Typography variant="body2" color="error">
            {words('home.refused', 'Could not be read')}
          </Typography>
        ) : (
          <Typography variant="h5">{isPending ? '…' : (total ?? '—')}</Typography>
        )}
      </CardActionArea>
    </Card>
  );
}
