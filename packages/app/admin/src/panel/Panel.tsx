import { FougereError } from '@fougere/core/contract';
import { Dialog } from '@mui/material';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import type { AuthProvider } from 'react-admin';
import { AppClient, type Fetcher } from '@fougere/app/client';
import { FougereAdmin } from '../screen/FougereAdmin.js';
import type { AdminSession } from '../server/AdminSession.js';
import type { SignIn } from './SignIn.js';
import { SignInCard } from './SignInCard.js';
import { SignInPage } from './SignInPage.js';

interface Refusal {
  message: string;
  /** Who is signed in and may not enter all the same. */
  email?: string;
}

/** The panel `/admin` serves: it asks to be let in, then draws the app. Who is no longer let in signs in over the page, which keeps what was typed. */
export function Panel({
  endpoint,
  fetcher,
  signIn,
}: {
  endpoint: string;
  fetcher: Fetcher;
  signIn: SignIn;
}): ReactElement | null {
  const [session, setSession] = useState<AdminSession>();
  const [refusal, setRefusal] = useState<Refusal>();

  const open = async () => {
    try {
      const answer = (await new AppClient(fetcher, endpoint).send({
        address: 'admin',
        op: 'open',
      })) as AdminSession;
      setSession((current) =>
        current && current.user?.email === answer.user?.email ? current : answer,
      );
      setRefusal(undefined);
    } catch (failure) {
      setRefusal({
        message: FougereError.from(failure).message,
        email: await signIn.email(),
      });
    }
  };
  const leave = async () => {
    await signIn.leave();
    setSession(undefined);
    await open();
  };
  useEffect(() => {
    void open();
  }, []);
  useEffect(() => {
    if (session) document.title = session.title;
  }, [session]);

  const authProvider = useMemo(
    (): AuthProvider | undefined =>
      session?.user && {
        login: async () => {},
        checkAuth: async () => {},
        getPermissions: async () => undefined,
        getIdentity: async () => ({
          id: session.user!.email ?? '',
          fullName: session.user!.name ?? session.user!.email,
        }),
        logout: leave,
        checkError: async (failure) => {
          if (
            ['UNAUTHORIZED', 'FORBIDDEN'].includes(
              (failure as { code?: string }).code ?? '',
            )
          )
            await open();
        },
      },
    [session],
  );

  const card = refusal && (
    <SignInCard
      signIn={signIn}
      refusal={refusal.message}
      email={refusal.email}
      onEntered={open}
      onLeft={leave}
    />
  );
  if (!session) return card ? <SignInPage>{card}</SignInPage> : null;

  return (
    <>
      <FougereAdmin
        key={session.user?.email}
        title={session.title}
        endpoint={session.surface ? `${endpoint}/${session.surface}` : endpoint}
        fetcher={fetcher}
        resources={session.resources}
        authProvider={authProvider}
      />
      {card && <Dialog open>{card}</Dialog>}
    </>
  );
}
