/** The session. */
import { writable, derived, get, type Readable } from 'svelte/store';
import {
  AppClient,
  CurrentSession,
  fetcher,
  mountedReads,
  type SessionView,
} from '@fougere/app/client';

const session = writable<SessionView>({ user: null });
let fetched = false;

/** Seed the store from what the server already resolved (a `load` function's data). */
export function hydrateSession(view: SessionView): void {
  fetched = true;
  session.set(view);
}

/** Asks who is signed in; when that changed, what is on screen is read again. */
export async function refreshSession(): Promise<void> {
  const before = fetched ? get(session) : undefined;
  const view = await new CurrentSession(new AppClient(fetcher)).read();
  fetched = true;
  session.set(view);
  if (before && CurrentSession.isAnother(before, view)) mountedReads.refresh();
}

export function useCurrentUser<TUser = Record<string, unknown>>() {
  if (!fetched && typeof window !== 'undefined') void refreshSession();

  return {
    session: session as Readable<SessionView>,
    user: derived(session, ($session) => ($session.user ?? null) as TUser | null),
    loggedIn: derived(session, ($session) => $session.user != null),
    refresh: refreshSession,
  };
}
