/** `@fougere/app` — what an app host needs and what no host owns. */
export {
  configureFougere,
  extendFougere,
  useFougereApp,
  useFougereConfig,
  reloadFougere,
  releaseFougere,
  useFougereAuth,
  type FougereServerConfig,
} from './server/boot.js';

export { authOf } from './server/auth.js';
export { Caller } from './server/Caller.js';
export { stateFor } from './server/state.js';
export { invokeOn, type CallTarget, type Invoke } from './server/invoke.js';

export {
  CurrentSession,
  type CallSender,
  type SessionView,
} from './page/CurrentSession.js';

export type { SchemaView } from '@fougere/schema';
export { EntityForm } from './form/EntityForm.js';
export { EntityTable } from './form/EntityTable.js';
export {
  type FormRow,
  type FormValues,
  type FormErrors,
  type FormFieldName,
} from './form/FormRow.js';
export { type FormField, type FormReference } from './form/FormField.js';
export { Choices, type Choice, type Offer } from './form/Choices.js';
export { type TableColumn } from './form/TableColumn.js';

export { createMemoryStorage } from '@fougere/adapter-memory';
