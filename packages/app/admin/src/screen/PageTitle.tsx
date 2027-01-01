import type { ReactElement } from 'react';
import { FieldLabel } from '@fougere/app/client';
import type { AdminResource } from '../resource/AdminResource.js';
import { useAdmin } from './AdminContext.js';

/** Where a reader is: the frond, when there are several, then the resource. Ex: `Shop / Orders`. */
export function PageTitle({ resource }: { resource: AdminResource }): ReactElement {
  const { model } = useAdmin();

  return (
    <span>
      {model.byFrond().length > 1 ? `${FieldLabel.words(resource.frond)} / ` : ''}
      {resource.plural}
    </span>
  );
}
