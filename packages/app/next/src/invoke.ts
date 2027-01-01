import {
  CurrentSession,
  invokeOn,
  stateFor,
  useFougereApp,
  type CallTarget,
  type Invoke,
  type SessionView,
} from '@fougere/app';
import type { InvocationContext } from '@fougere/core';
import { PageRequest } from './PageRequest.js';

type CallInput = Partial<InvocationContext>;

/**
 * Calls an operation from a server page, as whoever asked for the page.
 * Ex: `const { items } = await invoke(post, 'list')`.
 */
export const invoke: Invoke = async (
  target: CallTarget,
  opOrInput?: string | CallInput,
  input?: CallInput,
): Promise<never> => {
  const headers = await PageRequest.headers();
  const app = await useFougereApp();

  return invokeOn<never>(
    app,
    target,
    opOrInput,
    input,
    headers ? await stateFor(headers, app) : {},
  );
};

/**
 * Who asked for the page, for a layout to hand to `<FougereSession>` so it arrives knowing its user.
 * Ex: `const { user } = await getSession<User>()`.
 */
export async function getSession<User = Record<string, unknown>>(): Promise<
  SessionView<User>
> {
  return new CurrentSession({ send: (call) => invoke(call) }).read<User>();
}
