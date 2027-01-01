import { BootError, type App, type Dependency, type Storage } from '@fougere/core';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import type { BetterAuthOptions } from './BetterAuthOptions.js';
import { accountOf } from './entity/AuthAccount.js';
import { sessionOf } from './entity/AuthSession.js';
import { AuthUser } from './entity/AuthUser.js';
import { AuthVerification } from './entity/AuthVerification.js';
import type { Storages } from './adapter/AuthAdapter.js';

/** The entity holding the rows of each better-auth model: the project's when it names one, else the package's. */
export class AuthModels {
  readonly user: NonNullable<BetterAuthOptions['user']>;

  private readonly schemas: ReadonlyMap<string, SchemaView>;

  constructor(private readonly options: BetterAuthOptions) {
    const user = options.user ?? AuthUser;
    this.user = user;
    this.schemas = new Map<string, SchemaView>([
      ['user', user],
      ['session', options.session ?? sessionOf(user)],
      ['account', options.account ?? accountOf(user)],
      ['verification', options.verification ?? AuthVerification],
    ]);
  }

  get session(): SchemaView {
    return this.schemas.get('session')!;
  }

  /** Those the auth frond holds: every one but the user a project keeps in a frond of its own. */
  get entities(): SchemaView[] {
    return [...this.schemas.values()].filter((schema) => schema !== this.options.user);
  }

  /** The transaction a sign-up writes in. */
  get transaction(): Dependency {
    return `Transaction<[${[...this.schemas.values()].map(({ name }) => name).join(', ')}]>`;
  }

  /** The storages a transaction hands, in the order it lists them. */
  named(storages: readonly Storage[]): Storages {
    return new Map([...this.schemas.keys()].map((model, at) => [model, storages[at]!]));
  }

  storagesIn(app: App): Storages {
    return new Map(
      [...this.schemas].map(([model, schema]) => [
        model,
        this.storageOf(app, model, schema),
      ]),
    );
  }

  private storageOf(app: App, model: string, schema: SchemaView): Storage {
    const entity = lowerFirst(schema.name);
    const storage = app.storageFor(entity);
    if (storage) return storage;

    throw new BootError({
      code: 'auth-entity-missing',
      subject: entity,
      message: `better-auth writes ${model} into ${entity}, and no frond in this process has that entity.`,
    });
  }
}
