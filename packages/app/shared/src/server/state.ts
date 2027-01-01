import type { App } from '@fougere/core';
import { Caller } from './Caller.js';

/** The request state for these headers, read by code that sends no cookie back. Empty when no auth is declared, or nobody is signed in. */
export async function stateFor(
  headers: Headers,
  app: App,
): Promise<Record<string, unknown>> {
  return (await Caller.in(app, headers, { extend: false }))?.state ?? {};
}
