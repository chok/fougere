import type { ReactElement } from 'react';
import type { FormField, TableColumn } from '@fougere/app/client';
import type { AdminResource } from '../resource/AdminResource.js';

/** One field drawn otherwise, by `address.field`; `defaultRender` is what it would have been. */
export interface AdminRenderers {
  fields?: Record<
    string,
    (field: {
      resource: AdminResource;
      column: TableColumn;
      defaultRender: () => ReactElement;
    }) => ReactElement
  >;
  inputs?: Record<
    string,
    (field: {
      resource: AdminResource;
      field: FormField;
      defaultRender: () => ReactElement;
    }) => ReactElement
  >;
}
