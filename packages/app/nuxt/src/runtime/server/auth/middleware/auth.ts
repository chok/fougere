import { defineEventHandler } from 'h3';
import { Caller, useFougereApp } from '@fougere/app';

/** Puts the session and the user the request's cookie names on `event.context`. */
export default defineEventHandler(async (event) => {
  if (event.path.startsWith('/auth/') || !event.headers.get('cookie')) return;

  const caller = await Caller.of(await useFougereApp(), event.headers);
  if (!caller) return;

  event.context.user = caller.user;
  event.context.session = caller.session;
});
