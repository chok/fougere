/** The app's answer for a host that routes by file — it boots the app, and hands each request to `answer`. */
import { BootError } from '@fougere/core';
import { answer, mounted, type AnswerOptions } from './answer.js';
import { useFougereApp } from './server/boot.js';
import { FallbackResponse } from './server/FallbackResponse.js';

/** The app's answer for a host that routes by file: boots at the first request, and a request no door answers is a 404. */
export async function fougere(
  request: Request,
  options: AnswerOptions = {},
): Promise<Response> {
  const app = await useFougereApp().catch((failure: unknown) => {
    if (failure instanceof BootError) return failure;
    throw failure;
  });
  const fallback = new FallbackResponse(request);
  if (app instanceof BootError) return fallback.refusedBoot(app);

  return (await answer(app, request, options)) ?? fallback.notFound(app);
}

/** What a door of the app answers, for a server that has none of its own and keeps the rest for its pages. */
export async function answered(
  request: Request,
  options: AnswerOptions = {},
): Promise<Response | undefined> {
  const app = await useFougereApp().catch(() => undefined);

  return app && answer(app, request, options);
}

/** What an extension of the app answers under its own path, for a host whose own routes keep the rest. */
export async function mountedPage(
  request: Request,
  options: AnswerOptions = {},
): Promise<Response | undefined> {
  const app = await useFougereApp().catch(() => undefined);

  return app && mounted(app, request, options);
}
