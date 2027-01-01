export { type EntityClass } from './page/EntityClass.js';
export { type CallInput } from './page/CallInput.js';
export { type Fetcher } from './page/Fetcher.js';
export { fetcher } from './page/browserFetcher.js';
export { CALL_PATH } from '@fougere/transport-http/client';
export { facade, facadeOf } from './page/facade.js';
export { AppClient } from './page/AppClient.js';
export { FacadeOperation } from './page/FacadeOperation.js';
export { LatestRequest } from './page/LatestRequest.js';
export { MountedReads, mountedReads } from './page/MountedReads.js';
export { ResultPage } from './page/ResultPage.js';
export {
  CurrentSession,
  type CallSender,
  type SessionView,
} from './page/CurrentSession.js';

export type {
  Addresses,
  Answer,
  AnyHandler,
  CallInputOf,
  FacadeName,
  FougereHandlers,
  FougereOperations,
  HandlerOf,
  KnownCriteria,
  ReadOf,
  Refused,
  RefusedError,
  Rows,
} from '@fougere/core/contract';

export type { SchemaView } from '@fougere/schema';
export { EntityForm } from './form/EntityForm.js';
export { Submission } from './form/Submission.js';
export { FieldLabel } from './form/FieldLabel.js';
export { EntityTable } from './form/EntityTable.js';
export {
  type FormRow,
  type FormValues,
  type FormErrors,
  type FormFieldName,
} from './form/FormRow.js';
export { type FormField, type FormReference } from './form/FormField.js';
export { type FormOptions } from './form/FormOptions.js';
export { Choices, type Choice, type Offer } from './form/Choices.js';
export { type TableColumn } from './form/TableColumn.js';
