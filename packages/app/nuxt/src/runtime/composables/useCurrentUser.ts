/** The session. */
import { refreshNuxtData, useState, useRequestFetch } from '#imports';
import { computed } from 'vue';
import {
  AppClient,
  CurrentSession,
  mountedReads,
  type Fetcher,
  type SessionView,
} from '@fougere/app/client';

export function useCurrentUser<TUser = Record<string, unknown>>() {
  const session = useState<SessionView>('fougere:session', () => ({ user: null }));
  const fetcher = useRequestFetch();

  const user = computed(() => (session.value.user ?? null) as TUser | null);
  const loggedIn = computed(() => session.value.user != null);

  /** Asks who is signed in; when that changed, what is on screen is read again. */
  async function refresh(): Promise<void> {
    const before = session.value;
    session.value = await new CurrentSession(new AppClient(fetcher as Fetcher)).read();
    if (CurrentSession.isAnother(before, session.value))
      await refreshNuxtData(mountedReads.keysOf());
  }

  return { session, user, loggedIn, refresh };
}
