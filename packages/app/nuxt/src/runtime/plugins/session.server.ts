/** Session hydration — server half of useCurrentUser: the page ships with its user, no round-trip. */
import { defineNuxtPlugin, useRequestFetch, useState } from '#imports';
import { AppClient, CurrentSession, type Fetcher, type SessionView } from '@fougere/app/client';

export default defineNuxtPlugin(async () => {
  const view = await new CurrentSession(new AppClient(useRequestFetch() as Fetcher)).read();
  useState<SessionView>('fougere:session', () => view);
});
