/** The panel `/admin` serves: it asks to be let in, then draws the app. */
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { AuthProvider } from 'react-admin';
import { AppClient, fetcher } from '@fougere/app/client';
import { FougereAdmin } from '../screen/FougereAdmin.js';
import { darkTheme, lightTheme } from '../screen/theme.js';
import type { AdminSession } from '../server/AdminSession.js';
import { SignIn } from './SignIn.js';
import { SignInPage } from './SignInPage.js';

/** The address of the page, its calls going under it. */
const endpoint = `${location.pathname.replace(/\/$/, '')}/call`;

const signIn = new SignIn(document.documentElement.dataset.auth);

function Panel(): ReactElement | null {
  const [session, setSession] = useState<AdminSession>();
  const [refusal, setRefusal] = useState<string>();

  const open = () => new AppClient(fetcher, endpoint).send({ address: 'admin', op: 'open' }).then(
    (answer) => { setSession(answer as AdminSession); setRefusal(undefined); },
    (failure: Error) => { setSession(undefined); setRefusal(failure.message); },
  );
  useEffect(() => { void open(); }, []);
  useEffect(() => { if (session) document.title = session.title; }, [session]);

  const authProvider = useMemo((): AuthProvider | undefined => session?.user && {
    login: async () => {},
    checkAuth: async () => {},
    getPermissions: async () => undefined,
    getIdentity: async () => ({ id: session.user!.email ?? '', fullName: session.user!.name ?? session.user!.email }),
    logout: async () => {
      if (signIn.exists()) await signIn.leave();
      await open();
    },
    checkError: async (failure) => {
      if ((failure as { code?: string }).code === 'UNAUTHORIZED') await open();
    },
  }, [session]);

  if (refusal !== undefined) return <SignInPage signIn={signIn} refusal={refusal} onEntered={() => { void open(); }} />;
  if (!session) return null;

  return <FougereAdmin title={session.title} endpoint={session.surface ? `${endpoint}/${session.surface}` : endpoint} resources={session.resources} authProvider={authProvider} />;
}

const theme = createTheme(matchMedia('(prefers-color-scheme: dark)').matches ? darkTheme : lightTheme);

createRoot(document.getElementById('root')!).render(<ThemeProvider theme={theme}><CssBaseline /><Panel /></ThemeProvider>);
