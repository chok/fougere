/** @vitest-environment jsdom */
import {
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { answer } from '@fougere/app/answer';
import type { Fetcher } from '@fougere/app/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Panel } from '../src/panel/Panel.js';
import { SignIn } from '../src/panel/SignIn.js';
import { shop } from './shop.js';

configure({ asyncUtilTimeout: 60_000 });

let running: Awaited<ReturnType<typeof shop>>;
beforeAll(async () => {
  running = await shop();
}, 30_000);
afterAll(() => running.app.dispose());
afterEach(cleanup);

/** Who holds the session of the browser; the role is the first word of the address. */
let signedIn: string | undefined;

class SessionSignIn extends SignIn {
  constructor() {
    super('/auth');
  }

  override async email() {
    return signedIn;
  }

  override async enter(email: string) {
    signedIn = email;
  }

  override async leave() {
    signedIn = undefined;
  }
}

const fetcher: Fetcher = async <T,>(
  url: string,
  { method, body }: { method: 'POST'; body: unknown },
) => {
  const state =
    signedIn === undefined
      ? { role: 'visitor' }
      : { role: signedIn.split('@')[0]!, user: { email: signedIn } };

  return (await (await answer(
    running.app,
    new Request(new URL(url, 'http://localhost'), { method, body: JSON.stringify(body) }),
    { state },
  ))!.json()) as T;
};
const open = (path: string) => {
  window.location.hash = `#${path}`;
  render(
    <Panel endpoint="/backoffice/call" fetcher={fetcher} signIn={new SessionSignIn()} />,
  );
};
const signInAs = async (email: string) => {
  fireEvent.change(await screen.findByLabelText(/Email/), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/Password/), {
    target: { value: 'password-1' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
};

describe('who opens the panel', () => {
  beforeEach(() => {
    signedIn = undefined;
  });

  it('reads that their account may not enter, and signs in with another', async () => {
    open('/');
    await signInAs('visitor@example.com');

    expect(
      await screen.findByText('You are signed in as visitor@example.com.'),
    ).toBeTruthy();
    expect(screen.getByText('The shop staff only.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in as someone else' }));
    await signInAs('staff@example.com');
    expect(await screen.findByText('37')).toBeTruthy();
  });

  it('signs in again over the page when the session is over, and finds what was typed', async () => {
    signedIn = 'staff@example.com';
    open('/ticket/T-1');
    fireEvent.change(await screen.findByLabelText(/About/), {
      target: { value: 'Half written' },
    });
    signedIn = undefined;
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('The shop staff only.')).toBeTruthy();
    await signInAs('staff@example.com');

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((screen.getByLabelText(/About/) as HTMLInputElement).value).toBe(
      'Half written',
    );
  });
});
