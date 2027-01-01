/** Session hydration — server half of useCurrentUser: the page ships with its user, no round-trip. */
import { defineNuxtPlugin, useRequestEvent, useRequestFetch, useState } from '#imports';
import {
  AppClient,
  CurrentSession,
  type Fetcher,
  type SessionView,
} from '@fougere/app/client';

export default defineNuxtPlugin(async () => {
  const isSignedIn = useRequestEvent()?.context.user != null;
  const view = isSignedIn
    ? await new CurrentSession(new AppClient(useRequestFetch() as Fetcher)).read()
    : { user: null };
  useState<SessionView>('fougere:session', () => view);
});
