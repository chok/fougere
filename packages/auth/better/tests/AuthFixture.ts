import { createSqliteSource } from '@fougere/adapter-sql';
import {
  createApp,
  migrating,
  type App,
  type FrondDescriptor,
  type Storage,
} from '@fougere/core';
import { betterAuth, type BetterAuthOptions } from '../src/index.js';

export const ORIGIN = 'http://localhost:4000';
export const ADA = { name: 'Ada', email: 'ada@example.com', password: 'analytical' };

interface FixtureOptions extends Partial<BetterAuthOptions> {
  fronds?: FrondDescriptor[];
}

/** What fails in a storage, as a disk or a connection would. */
class Faults {
  gesture: string | undefined;

  around(name: string, storage: Storage): Storage {
    return new Proxy(storage, {
      get: (target, gesture) => {
        const value = (target as unknown as Record<PropertyKey, unknown>)[gesture];
        if (typeof value !== 'function') return value;

        return (...args: unknown[]) => {
          if (this.gesture === `${name}.${String(gesture)}`) throw new Error('disk full');

          return (value as (...given: unknown[]) => unknown).apply(target, args);
        };
      },
    });
  }
}

/** An app over SQLite whose people sign in through the paths a page asks. */
export class AuthFixture {
  private constructor(
    readonly app: App,
    private readonly faults: Faults,
  ) {}

  /** Makes a gesture of an entity fail, until told otherwise. Ex: `account.create`. */
  breaks(gesture?: string): void {
    this.faults.gesture = gesture;
  }

  static async boot({
    fronds = [],
    ...options
  }: FixtureOptions = {}): Promise<AuthFixture> {
    const source = createSqliteSource({ path: ':memory:' });
    const faults = new Faults();
    const watching =
      (factory: (entity: never, name: string) => Storage) =>
      (entity: never, name: string) =>
        faults.around(name, factory(entity, name));
    const app = await createApp({
      fronds: [
        ...fronds,
        betterAuth({
          secret: 'x'.repeat(32),
          baseUrl: ORIGIN,
          providers: { credential: { minPasswordLength: 6 } },
          ...options,
        }),
      ],
      storageFactory: watching(source.storageFactory as never) as never,
      transacted: ((_source: string, work: (factory: unknown) => Promise<unknown>) =>
        source.transacted((factory) => work(watching(factory as never)))) as never,
      extensions: [
        migrating((booted) => source.migrate!({ entities: booted.fronds.schemas() })),
      ],
      onDispose: source.close,
    });

    return new AuthFixture(app, faults);
  }

  ask(
    path: string,
    { cookie = '', body }: { cookie?: string; body?: object } = {},
  ): Promise<Response> {
    const headers = { 'content-type': 'application/json', origin: ORIGIN, cookie };
    const [mount] = this.app.mounts;
    const request = new Request(
      `${ORIGIN}${mount!.path(this.app)}${path}`,
      body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers },
    );

    return mount!.answer(this.app, request, async () => ({})) as Promise<Response>;
  }

  async signUp(person: object = ADA): Promise<string> {
    return AuthFixture.cookieOf(await this.ask('/sign-up/email', { body: person }));
  }

  async rows(entity: string): Promise<Record<string, any>[]> {
    return [...(await this.app.storageFor(entity)!.list())];
  }

  static cookieOf(response: Response): string {
    return response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(';')[0])
      .join('; ');
  }
}
