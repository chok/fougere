/** The sign-in the app serves, as the panel uses it: with an email and a password, by cookie. */
export class SignIn {
  /** `path` is where the app answers it, `undefined` when it serves none. */
  constructor(private readonly path: string | undefined) {}

  exists(): boolean {
    return this.path !== undefined;
  }

  /** Throws the reason when it is refused. */
  async enter(email: string, password: string): Promise<void> {
    await this.post('sign-in/email', { email, password });
  }

  async leave(): Promise<void> {
    if (!this.exists()) return;
    await this.post('sign-out', {});
  }

  /** The address of who is signed in, `undefined` when nobody is. */
  async email(): Promise<string | undefined> {
    if (!this.exists()) return undefined;
    const response = await fetch(`${this.path}/get-session`).catch(() => undefined);
    const session = response?.ok
      ? ((await response.json()) as { user?: { email?: string } } | null)
      : undefined;

    return session?.user?.email;
  }

  private async post(action: string, body: object): Promise<void> {
    const response = await fetch(`${this.path}/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.ok) return;

    const { message } = (await response.json().catch(() => ({}))) as { message?: string };
    throw new Error(message ?? `The app answered ${response.status}.`);
  }
}
