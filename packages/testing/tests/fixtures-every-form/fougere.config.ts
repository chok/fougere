import '@fougere/adapter-memory';
import '@fougere/adapter-rest';
import '@fougere/state-cookie';

/** Every form a frond may be written with, in one project: what `pnpm contract:check` reads each of them off. */
export default {
  sources: { main: { type: 'memory' } },
  protocols: { rest: { openapi: {} } },
  state: { cart: { cookie: {} } },
};
