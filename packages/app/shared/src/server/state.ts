import type { App } from '@fougere/core';
import { Caller } from './Caller.js';

/** The request state for these headers. Empty when no auth is declared, or nobody is signed in. */
export async function stateFor(headers: Headers, app: App): Promise<Record<string, unknown>> {
  return (await Caller.of(app, headers))?.state ?? {};
}
