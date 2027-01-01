import { FougereError } from '@fougere/core/contract';
import { Alert, Box, Button, TextField, Typography } from '@mui/material';
import { useState, type FormEvent, type ReactElement } from 'react';
import type { SignIn } from './SignIn.js';

interface SignInCardProps {
  signIn: SignIn;
  /** Why the caller is not let in. */
  refusal: string;
  /** Who is signed in already. */
  email?: string;
  onEntered: () => Promise<void>;
  onLeft: () => Promise<void>;
}

/** Who is not let in reads why, then signs in, or signs out of an account that may not enter. */
export function SignInCard({
  signIn,
  refusal,
  email,
  onEntered,
  onLeft,
}: SignInCardProps): ReactElement {
  const [failure, setFailure] = useState<string>();
  const [isSending, setSending] = useState(false);

  const send = async (gesture: () => Promise<void>) => {
    setSending(true);
    setFailure(undefined);
    try {
      await gesture();
    } catch (error) {
      setFailure(FougereError.from(error).message);
    } finally {
      setSending(false);
    }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = new FormData(event.currentTarget);
    void send(async () => {
      if (email !== undefined) return onLeft();
      await signIn.enter(String(typed.get('email')), String(typed.get('password')));
      await onEntered();
    });
  };
  const isAsking = signIn.exists() && email === undefined;

  return (
    <Box component="form" onSubmit={submit} sx={{ p: 3, display: 'grid', gap: 2 }}>
      <Typography variant="h6" component="h1">
        {isAsking ? 'Sign in' : 'You may not enter'}
      </Typography>
      {email !== undefined && (
        <Typography variant="body2">You are signed in as {email}.</Typography>
      )}
      <Typography variant="body2" color="text.secondary">
        {refusal}
      </Typography>
      {isAsking && (
        <>
          <TextField
            name="email"
            type="email"
            label="Email"
            autoComplete="username"
            required
            autoFocus
          />
          <TextField
            name="password"
            type="password"
            label="Password"
            autoComplete="current-password"
            required
          />
        </>
      )}
      {failure && <Alert severity="error">{failure}</Alert>}
      {signIn.exists() && (
        <Button type="submit" variant="contained" disabled={isSending}>
          {isAsking ? 'Sign in' : 'Sign in as someone else'}
        </Button>
      )}
    </Box>
  );
}
