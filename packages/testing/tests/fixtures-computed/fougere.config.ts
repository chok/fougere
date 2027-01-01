import '@fougere/adapter-graphql';
import '@fougere/adapter-rest';
import '@fougere/adapter-sql';
import { defineFougere } from '@fougere/core';

export default defineFougere({
  protocols: { rest: {}, graphql: {} },
  sources: { main: { type: 'sqlite', path: ':memory:' } },
});
