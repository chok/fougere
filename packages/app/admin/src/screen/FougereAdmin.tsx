'use client';
import { Alert, Box, Button } from '@mui/material';
import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactElement,
} from 'react';
import { Admin, CustomRoutes, Resource, type AdminProps } from 'react-admin';
import { Route } from 'react-router-dom';
import {
  AppClient,
  CALL_PATH,
  fetcher as browserFetcher,
  type Fetcher,
} from '@fougere/app/client';
import type { IdentityCard } from '@fougere/core/contract';
import { AdminDataProvider } from '../provider/AdminDataProvider.js';
import { AdminModel } from '../resource/AdminModel.js';
import type { AdminResource } from '../resource/AdminResource.js';
import type { ResourceSettings } from '../resource/ResourceSettings.js';
import { AdminContext } from './AdminContext.js';
import { AdminLayout } from './AdminLayout.js';
import type { AdminRenderers } from './AdminRenderers.js';
import { HomePage } from './HomePage.js';
import { ResourceList } from './ResourceList.js';
import { ResourceCreate, ResourceEdit, ResourceShow } from './ResourcePages.js';
import { darkTheme, lightTheme } from './theme.js';

type Page = 'list' | 'show' | 'create' | 'edit';

export interface FougereAdminProps extends Omit<
  AdminProps,
  'dataProvider' | 'children' | 'title'
> {
  title?: string;
  /** Where the app answers its calls, a surface included. */
  endpoint?: string;
  fetcher?: Fetcher;
  /** What the screens say otherwise than the code does, by address. */
  resources?: Record<string, ResourceSettings>;
  /** One field drawn otherwise, by `address.field`. */
  renderers?: AdminRenderers;
  /** A page of a resource written whole, by address. */
  pages?: Record<string, Partial<Record<Page, ComponentType>>>;
}

const NOTHING = {};

/**
 * The admin panel as a component, for a React app that draws some of it itself.
 *
 * Documented: [an admin panel](https://fougere.dev/docs/serve/admin).
 */
export function FougereAdmin({
  title = 'Admin',
  endpoint = CALL_PATH,
  fetcher = browserFetcher,
  resources = NOTHING,
  renderers = NOTHING,
  pages = NOTHING,
  ...props
}: FougereAdminProps): ReactElement {
  const [attempt, setAttempt] = useState(0);
  const client = useMemo(
    () => new AppClient(fetcher, endpoint),
    [fetcher, endpoint, attempt],
  );
  const [model, setModel] = useState<AdminModel>();
  const [failure, setFailure] = useState<Error>();
  useEffect(() => {
    let isCurrent = true;
    void client.send({ address: 'rpc', op: 'discover' }).then(
      (card) => {
        if (!isCurrent) return;
        setModel(new AdminModel(card as IdentityCard, resources));
        setFailure(undefined);
      },
      (refusal: Error) => {
        if (isCurrent) setFailure(refusal);
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [client, resources]);
  const dataProvider = useMemo(
    () => model && new AdminDataProvider(client, model).functions(),
    [client, model],
  );

  if (failure)
    return (
      <Unanswered failure={failure} onRetry={() => setAttempt((count) => count + 1)} />
    );
  if (!model || !dataProvider) return <Box sx={{ p: 4 }} aria-busy />;

  return (
    <AdminContext.Provider value={{ title, model, client, renderers }}>
      <Admin
        disableTelemetry
        lightTheme={lightTheme}
        darkTheme={darkTheme}
        layout={AdminLayout}
        dashboard={HomePage}
        {...props}
        title={title}
        dataProvider={dataProvider}
      >
        {model.resources.length > 0 ? (
          model.resources.map((resource) =>
            resourceElement(resource, pages[resource.name] ?? NOTHING),
          )
        ) : (
          <CustomRoutes>
            <Route path="/" element={<HomePage />} />
          </CustomRoutes>
        )}
      </Admin>
    </AdminContext.Provider>
  );
}

function resourceElement(
  resource: AdminResource,
  pages: Partial<Record<Page, ComponentType>>,
): ReactElement {
  return (
    <Resource
      key={resource.name}
      name={resource.name}
      options={{ label: resource.plural }}
      recordRepresentation={(row: Record<string, unknown>) => resource.nameOf(row)}
      list={
        pages.list ??
        (resource.serves('list') ? <ResourceList resource={resource} /> : undefined)
      }
      show={
        pages.show ??
        (resource.serves('findById') ? <ResourceShow resource={resource} /> : undefined)
      }
      create={
        pages.create ??
        (resource.createForm ? <ResourceCreate resource={resource} /> : undefined)
      }
      edit={
        pages.edit ??
        (resource.updateForm ? <ResourceEdit resource={resource} /> : undefined)
      }
    />
  );
}

function Unanswered({
  failure,
  onRetry,
}: {
  failure: Error;
  onRetry: () => void;
}): ReactElement {
  return (
    <Box sx={{ maxWidth: 460, mx: 'auto', mt: '20vh', px: 2 }}>
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={onRetry}>
            Try again
          </Button>
        }
      >
        The app did not answer. {failure.message}
      </Alert>
    </Box>
  );
}
