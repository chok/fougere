import { GraphQLError, type ExecutionResult } from 'graphql';
import { toPublicError } from '@fougere/core';

/** What a GraphQL caller may read: a refusal in its own words, an accident as `Internal error`. */
export function publicResult(result: ExecutionResult): ExecutionResult {
  if (!result.errors?.length) return result;

  return { ...result, errors: result.errors.map(publicError) };
}

function publicError(error: GraphQLError): GraphQLError {
  const thrown = error.originalError;
  if (!thrown || thrown instanceof GraphQLError) return error;

  const { message, ...extensions } = toPublicError(thrown);

  return new GraphQLError(message, {
    nodes: error.nodes,
    source: error.source,
    positions: error.positions,
    path: error.path,
    extensions: { ...error.extensions, ...extensions },
  });
}
