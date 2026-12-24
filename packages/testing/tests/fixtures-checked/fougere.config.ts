import '@fougere/adapter-rest';
import '@fougere/adapter-graphql';
import { defineFougere } from '@fougere/core';

export default defineFougere({ protocols: { rest: {}, graphql: {} } });
