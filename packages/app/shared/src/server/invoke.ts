import { callValueOf, createAppRunner, type App, type FrondCall, type InvocationContext } from '@fougere/core';
import type { EntityClass } from '../page/EntityClass.js';

type CallInput = Partial<InvocationContext>;

/** Calls an operation server-side, in process or over the wire as the topology says. */
export async function invokeOn<T = unknown>(
  app: App,
  target: EntityClass | FrondCall,
  opOrInput?: string | CallInput,
  input?: CallInput,
  state: Record<string, unknown> = {},
): Promise<T> {
  const { call, invocation } = callValueOf(target, opOrInput, input);
  const explicit = typeof opOrInput === 'string' ? input : opOrInput;

  return (await createAppRunner(app)(call, { ...invocation, state: explicit?.state ?? state })) as T;
}
