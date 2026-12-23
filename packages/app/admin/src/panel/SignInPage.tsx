import { Alert, Box, Button, Card, TextField, Typography } from '@mui/material';
import { useState, type FormEvent, type ReactElement } from 'react';
import type { SignIn } from './SignIn.js';

/** Who is not let in reads why, and signs in where the app has a sign-in. */
export function SignInPage({ signIn, refusal, onEntered }: { signIn: SignIn; refusal: string; onEntered: () => void }): ReactElement {
  const [failure, setFailure] = useState<string>();
  const [isSending, setSending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = new FormData(event.currentTarget);
    setSending(true);
    setFailure(undefined);
    try {
      await signIn.enter(String(typed.get('email')), String(typed.get('password')));
      onEntered();
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card component="form" onSubmit={submit} sx={{ width: '100%', maxWidth: 360, p: 3, display: 'grid', gap: 2 }}>
        <Typography variant="h6" component="h1">{signIn.exists() ? 'Sign in' : 'You may not enter'}</Typography>
        <Typography variant="body2" color="text.secondary">{refusal}</Typography>
        {signIn.exists() && (
          <>
            <TextField name="email" type="email" label="Email" autoComplete="username" required autoFocus />
            <TextField name="password" type="password" label="Password" autoComplete="current-password" required />
            {failure && <Alert severity="error">{failure}</Alert>}
            <Button type="submit" variant="contained" disabled={isSending}>Sign in</Button>
          </>
        )}
      </Card>
    </Box>
  );
}
