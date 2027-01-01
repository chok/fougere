import { BadRequestError, BodyReader, BodyLimit } from '@fougere/core';
import type { GraphQLReceived } from './GraphQLDoor.js';
import type { GraphQLDocument } from './GraphQLRun.js';

/** Where every host mounts GraphQL. */
export const GRAPHQL_PATH = '/graphql';

/** An HTTP request, as GraphQL reads it. */
export class GraphQLRequest {
  private readonly url: URL;
  private readonly method: string;

  constructor(private readonly request: Request) {
    this.url = new URL(request.url);
    this.method = request.method.toUpperCase();
  }

  /**
   * The surface a path selects.
   * Ex: `/graphql/public` → `public`.
   */
  static surfaceIn(path: string, mountPath: string = GRAPHQL_PATH): string | undefined {
    const [bare = ''] = path.split('?');

    return bare.startsWith(mountPath)
      ? /^\/([^/]+)\/?$/.exec(bare.slice(mountPath.length))?.[1]
      : undefined;
  }

  get surface(): string | undefined {
    return GraphQLRequest.surfaceIn(this.url.pathname);
  }

  isAddressed(): boolean {
    const isMounted = this.url.pathname === GRAPHQL_PATH || this.surface !== undefined;

    return isMounted && (this.method === 'POST' || this.method === 'GET');
  }

  received(state: Record<string, unknown>): GraphQLReceived {
    const { headers } = this.request;
    if (this.method === 'GET')
      return {
        document: async () => this.queriedDocument(),
        readOnly: true,
        state,
        headers,
      };

    return {
      document: async () =>
        (await new BodyReader(BodyLimit.bytes).jsonOf(this.request)) as
          | GraphQLDocument
          | undefined,
      state,
      headers,
    };
  }

  private queriedDocument(): GraphQLDocument {
    const search = this.url.searchParams;

    return {
      query: search.get('query') ?? undefined,
      variables: this.queriedVariables(search.get('variables')),
      operationName: search.get('operationName') ?? undefined,
    };
  }

  private queriedVariables(
    variables: string | null,
  ): Record<string, unknown> | undefined {
    try {
      return variables ? JSON.parse(variables) : undefined;
    } catch (cause) {
      throw new BadRequestError('The variables are not valid JSON.', { cause });
    }
  }
}
