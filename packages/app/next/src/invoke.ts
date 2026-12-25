import { CurrentSession, invokeOn, useFougereApp, stateFor, type SessionView } from '@fougere/app';
import type { FrondCall, InvocationContext } from '@fougere/core';
import { PageRequest } from './PageRequest.js';

type EntityClass = { name: string };
type CallInput = Partial<InvocationContext>;

/** Calls an operation from a server page, as whoever asked for the page. */
export async function invoke<T = unknown>(entity: EntityClass, op: string, input?: CallInput): Promise<T>;
export async function invoke<T = unknown>(call: FrondCall, input?: CallInput): Promise<T>;
export async function invoke<T = unknown>(
  target: EntityClass | FrondCall,
  opOrInput?: string | CallInput,
  input?: CallInput,
): Promise<T> {
  const headers = await PageRequest.headers();
  const app = await useFougereApp();

  return invokeOn<T>(app, target, opOrInput, input, headers ? await stateFor(headers, app) : {});
}

/** The session a layout may hand to `<FougereSession>` so the page arrives knowing its user. */
export async function getSession(): Promise<SessionView> {
  return new CurrentSession({ send: (call) => invoke(call) }).read();
}
