/** Every door an app opens on HTTP, answered from a Web-standard `Request` — on any runtime, a Worker included. */
import { Protocols, type App, type FrondCall } from '@fougere/core';
import { Mounts } from './server/Mounts.js';
import { PageEnvelope } from './server/PageEnvelope.js';
import { Visit } from './server/Visit.js';

export { Mounts } from './server/Mounts.js';

export interface AnswerOptions {
  /** Who the caller is, when the host resolved it itself — read off the headers otherwise. */
  state?: Record<string, unknown>;
}

/** What the app answers to this request, or `undefined` when no door of it is the request's. */
export async function answer(
  app: App,
  request: Request,
  options: AnswerOptions = {},
): Promise<Response | undefined> {
  const visit = new Visit(app, request.headers, options.state);
  const response = await answerOf(app, request, visit.state);

  return response && visit.answered(response);
}

async function answerOf(
  app: App,
  request: Request,
  state: () => Promise<Record<string, unknown>>,
): Promise<Response | undefined> {
  const envelope = new PageEnvelope(request);
  if (envelope.isPosted()) return envelope.answer(app, state);

  for (const name of Object.keys(app.protocols)) {
    const response = await Protocols.resolve(name).answer?.(app, request, state);
    if (response) return response;
  }

  return new Mounts(app).answer(request, state);
}

/** What the app answers to a page that sends its calls to an address of its own, `undefined` when the request is no call of it. */
export async function answerCall(
  app: App,
  request: Request,
  {
    endpoint,
    state,
    admit,
  }: {
    endpoint: string;
    state: () => Promise<Record<string, unknown>>;
    admit?: (call: FrondCall) => Promise<void>;
  },
): Promise<Response | undefined> {
  const envelope = new PageEnvelope(request, endpoint);

  return envelope.isPosted() ? envelope.answer(app, state, admit) : undefined;
}

/** What an extension answers under its own path, or `undefined` when the request is under none. */
export async function mounted(
  app: App,
  request: Request,
  options: AnswerOptions = {},
): Promise<Response | undefined> {
  const visit = new Visit(app, request.headers, options.state);
  const response = await new Mounts(app).answer(request, visit.state);

  return response && visit.answered(response);
}
