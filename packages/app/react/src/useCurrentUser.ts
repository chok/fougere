'use client';
/** The session. */
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AppClient,
  CurrentSession,
  fetcher,
  mountedReads,
  type SessionView,
} from '@fougere/app/client';

const SessionContext = createContext<SessionView | null>(null);

/** Gives the page the session its server read, so it shows its user at once; `value` is what `getSession()` answers. */
export function FougereSession({
  value,
  children,
}: {
  value: SessionView<object>;
  children: ReactNode;
}) {
  return createElement(
    SessionContext.Provider,
    { value: value as SessionView },
    children,
  );
}

export function useCurrentUser<TUser = Record<string, unknown>>() {
  const hydrated = useContext(SessionContext);
  const [session, setSession] = useState<SessionView>(hydrated ?? { user: null });

  const shown = useRef(hydrated ?? undefined);

  /** Asks who is signed in; when that changed, what is on screen is read again. */
  const refresh = useCallback(async (): Promise<void> => {
    const before = shown.current;
    const view = await new CurrentSession(new AppClient(fetcher)).read();
    shown.current = view;
    setSession(view);
    if (before && CurrentSession.isAnother(before, view)) mountedReads.refresh();
  }, []);

  useEffect(() => {
    if (!hydrated) void refresh();
  }, [hydrated, refresh]);

  return {
    session,
    user: (session.user ?? null) as TUser | null,
    loggedIn: session.user != null,
    refresh,
  };
}
