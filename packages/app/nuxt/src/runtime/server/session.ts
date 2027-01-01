import { appendResponseHeader, createError, defineEventHandler } from 'h3';
import { statusOf } from '@fougere/http';
import { Caller, useFougereApp } from '@fougere/app';

/** Puts the session and the user the request's cookie names on `event.context`, and sends the cookie again when this visit extended the session. */
export default defineEventHandler(async (event) => {
  if (!event.headers.get('cookie')) return;

  const caller = await Caller.in(await useFougereApp(), event.headers).catch(
    (failure: Error) => {
      throw createError({
        statusCode: statusOf(failure),
        message: failure.message,
        cause: failure,
      });
    },
  );
  if (!caller) return;

  for (const cookie of caller.cookies) appendResponseHeader(event, 'set-cookie', cookie);
  event.context.user = caller.user;
  event.context.session = caller.session;
});
