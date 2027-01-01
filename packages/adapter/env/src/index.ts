/** The process environment — `ENTITY_FIELD`, read as the shape says, and never written. */
import { Format, type Accepted } from '@fougere/schema';
import { Sources, storageOver, type Source } from '@fougere/core';
import { Env, type Variables } from './Env.js';
import { EnvStore } from './EnvStore.js';

export { Env } from './Env.js';

export function createEnvSource(variables?: Variables): Source {
  const env = new Env(variables);

  return {
    storageFactory: storageOver((entity, name) => new EnvStore(env, entity, name)),
    name: 'env',
    value: async (entity, name) => env.value(entity, name),
    valueAt: (_entity, name, field) => env.place(name, field),
  };
}

const ENV = Format.object('source/env')
  .key('type', Format.tokens(['env']))
  .needs('type')
  .closed();

declare module '@fougere/core' {
  interface FougereSources {
    env: Accepted<typeof ENV>;
  }
}

Sources.register('env', { format: ENV, readOnly: true, open: () => createEnvSource() });
