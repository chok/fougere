import {
  NotFoundError,
  States,
  type KeeperEntry,
  type Storage,
  type StorageFor,
  type WrittenName,
} from '@fougere/core';
import type { SessionOptions } from './index.js';
import type StateSession from './StateSession.js';

/** The names kept in it, and what `state:` told each. */
export type Names = readonly KeeperEntry<SessionOptions>[];

/** What one request finds of its caller's session, and leaves in it. */
export class Session {
  private static readonly REFERENCE = 'session';

  private static readonly MAX_AGE = 30 * 24 * 3600;

  /** How many expired rows a new session takes away with it. */
  private static readonly SWEPT = 20;

  private constructor(
    private readonly carrier: unknown,
    private readonly rows: Storage<StateSession>,
    private readonly storageFor: StorageFor,
    /** How long the caller may stay away, in seconds. */
    private readonly maxAge: number,
    private readonly row: StateSession | undefined,
  ) {}

  /** The session a caller's cookie names; one that expired is none. */
  static async open(
    carrier: unknown,
    names: Names,
    storageFor: StorageFor,
  ): Promise<Session> {
    const rows = storageFor('stateSession') as Storage<StateSession> | undefined;
    if (!rows)
      throw new Error(
        'StateSession has no storage here — the session frond was not brought into this app.',
      );

    const cookies = await States.resolve('cookie').read(
      carrier,
      [{ name: Session.REFERENCE, options: {} }],
      storageFor,
    );
    const reference = cookies.get(Session.REFERENCE);
    const found = reference === undefined ? undefined : await rows.findById(reference);
    const ages = names.flatMap(({ options }) =>
      options.maxAge === undefined ? [] : [options.maxAge],
    );
    const maxAge = ages.length > 0 ? Math.max(...ages) : Session.MAX_AGE;
    const row =
      found?.expiresAt && found.expiresAt.getTime() <= Date.now() ? undefined : found;
    const session = new Session(carrier, rows, storageFor, maxAge, row);
    await session.renew();

    return session;
  }

  /** What it holds of these names. */
  tokens(names: Names): Map<string, string> {
    const values = this.row?.values ?? {};

    return new Map(
      names.flatMap(({ name }) =>
        values[name] === undefined ? [] : [[name, values[name]] as const],
      ),
    );
  }

  /** Keeps what the calls wrote; with no name left, the row and the cookie go. */
  async write(written: readonly WrittenName<SessionOptions>[]): Promise<void> {
    if (this.row && (await this.rewrite(this.row.id, written))) return;

    const values = Session.changed({}, written);
    if (Object.keys(values).length === 0) return;

    const id = this.newReference();
    await this.rows.create({ id, values, expiresAt: this.expiry() });
    await this.refer(id);
    await this.sweep();
  }

  /** Over what the row holds now, which another request of the same caller may have written since; false when one emptied it. */
  private async rewrite(
    id: string,
    written: readonly WrittenName<SessionOptions>[],
  ): Promise<boolean> {
    try {
      const { values } = await this.rows.update(id, (row) => ({
        values: Session.changed(row.values, written),
        expiresAt: this.expiry(),
      }));
      if (Object.keys(values).length === 0) await this.forget();

      return true;
    } catch (cause) {
      if (cause instanceof NotFoundError) return false;
      throw cause;
    }
  }

  /** A caller who keeps coming keeps its session, at one write per half life. */
  private async renew(): Promise<void> {
    if (!this.row) return;
    const left = (this.row.expiresAt?.getTime() ?? 0) - Date.now();
    if (left > this.lifetime() / 2) return;

    await this.rows.update(this.row.id, { expiresAt: this.expiry() });
    await this.refer(this.row.id);
  }

  private static changed(
    values: Record<string, string>,
    written: readonly WrittenName<SessionOptions>[],
  ): Record<string, string> {
    const next = { ...values };
    for (const { name, token } of written) {
      if (token === undefined) delete next[name];
      else next[name] = token;
    }

    return next;
  }

  private async forget(): Promise<void> {
    if (!this.row) return;
    await this.rows.delete(this.row.id);
    await this.refer(undefined);
  }

  private async sweep(): Promise<void> {
    const expired = await this.rows.list({
      where: { expiresAt: { lte: new Date() } },
      limit: Session.SWEPT,
    });
    for (const { id } of expired) await this.rows.delete(id);
  }

  private async refer(token: string | undefined): Promise<void> {
    await States.resolve('cookie').write(
      this.carrier,
      [{ name: Session.REFERENCE, token, options: { maxAge: this.maxAge } }],
      this.storageFor,
    );
  }

  private expiry(): Date {
    return new Date(Date.now() + this.lifetime());
  }

  private lifetime(): number {
    return this.maxAge * 1_000;
  }

  private newReference(): string {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));

    return btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}
