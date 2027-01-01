import { toPublicError } from '@fougere/core';
import { graphql, GraphQLError, type ExecutionResult, type GraphQLSchema } from 'graphql';

/** A document, its variables, and which operation of it to run. */
export interface GraphQLDocument {
  query?: string;
  variables?: Record<string, unknown>;
  operationName?: string;
}

/** A document run against a schema, with the state of its caller. */
export class GraphQLRun {
  constructor(
    private readonly schema: GraphQLSchema,
    private readonly state: Record<string, unknown> = {},
  ) {}

  async execute({
    query,
    variables,
    operationName,
  }: GraphQLDocument & { query: string }): Promise<ExecutionResult> {
    return graphql({
      schema: this.schema,
      source: query,
      variableValues: variables,
      operationName,
      contextValue: { state: this.state },
    });
  }

  /** What its caller may read: a refusal in its own words, an accident as `Internal error`. */
  static publicResult(result: ExecutionResult): ExecutionResult {
    return result.errors?.length
      ? { ...result, errors: result.errors.map(GraphQLRun.publicError) }
      : result;
  }

  private static publicError(error: GraphQLError): GraphQLError {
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
}
