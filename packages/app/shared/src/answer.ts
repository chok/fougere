/** Every door an app opens on HTTP, answered from a Web-standard `Request` — on any runtime, a Worker included. */
import { Protocols, type App } from '@fougere/core';
import { PageEnvelope } from './server/PageEnvelope.js';
import { stateFor } from './server/state.js';

export interface AnswerOptions {
  /** Who the caller is, when the host resolved it itself — read off the headers otherwise. */
  state?: Record<string, unknown>;
}

/** What the app answers to this request, or `undefined` when no door of it is the request's. */
export async function answer(app: App, request: Request, options: AnswerOptions = {}): Promise<Response | undefined> {
  const state = async () => options.state ?? stateFor(request.headers, app);
  const envelope = new PageEnvelope(request);
  if (envelope.isPosted()) return envelope.answer(app, await state());

  for (const name of Object.keys(app.protocols)) {
    const response = await Protocols.resolve(name, `protocols.${name}`).answer?.(app, request, state);
    if (response) return response;
  }

  return undefined;
}
