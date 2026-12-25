import { callValueOf, createAppRunner, type Answer, type App, type CallInputOf, type FacadeName, type FrondCall, type InvocationContext } from '@fougere/core';
import type { EntityClass } from '../page/EntityClass.js';

type CallInput = Partial<InvocationContext>;

/** What a server page may call: a facade, an entity class, or a raw address. */
export type CallTarget = EntityClass | FrondCall | FacadeName<unknown, string>;

/**
 * How a host calls an operation from the server, as whoever asked for the page.
 * Ex: `invoke(post, 'list', { query: { limit: 10 } })`, whose operations and answers are those of the facade.
 */
export interface Invoke {
  <Handler, Address extends string, Op extends keyof Handler & string>(
    facade: FacadeName<Handler, Address>, op: Op, input?: CallInputOf<Handler, Address, Op>,
  ): Promise<Answer<Handler, Op>>;
  <T = unknown>(entity: EntityClass, op: string, input?: CallInput): Promise<T>;
  <T = unknown>(call: FrondCall, input?: CallInput): Promise<T>;
}

/** Calls an operation server-side, in process or over the wire as the topology says. */
export async function invokeOn<T = unknown>(
  app: App,
  target: CallTarget,
  opOrInput?: string | CallInput,
  input?: CallInput,
  state: Record<string, unknown> = {},
): Promise<T> {
  const { call, invocation } = callValueOf(target, opOrInput, input);
  const sent = { ...invocation, state: (typeof opOrInput === 'string' ? input : opOrInput)?.state ?? state };
  const operation = app.facadeFor(call.address)?.[call.op] as ((sent: InvocationContext) => Promise<T>) | undefined;

  return operation ? operation(sent) : (createAppRunner(app)(call, sent) as Promise<T>);
}
