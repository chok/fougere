import type { App, FrondCall } from '@fougere/core';
import { upperFirst } from '@fougere/schema';
import { responseOf } from '@fougere/http';
import type { ExecutionResult, GraphQLSchema } from 'graphql';
import type { AppLike } from './app/AppLike.js';
import { AppSchema, type RegisterAllOptions } from './app/AppSchema.js';
import { AppSchemas } from './app/AppSchemas.js';
import { SchemaDraft, type PothosBuilder } from './draft/SchemaDraft.js';
import { ServedOperation } from './operation/ServedOperation.js';
import { GraphQLDoor } from './request/GraphQLDoor.js';
import { GraphQLRequest } from './request/GraphQLRequest.js';
import { GraphQLRun } from './request/GraphQLRun.js';

/** What a GraphQL request carries, whatever host read it. */
export interface AppQuery {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
  /** The audience, when the facade was mounted per surface. */
  surface?: string;
  /** What the server resolved about the caller — never what the wire claimed. */
  state?: Record<string, unknown>;
}

/** Auto-register GraphQL types and operations from a fougere App. */
export function registerAll(
  builder: PothosBuilder,
  app: AppLike,
  options?: RegisterAllOptions,
): void {
  new AppSchema(SchemaDraft.for(builder), app, options).register();
}

/** The schema of a surface the app declares, derived and kept; any other name is refused. */
export function schemaOf(app: AppLike, surface?: string): GraphQLSchema {
  return AppSchemas.for(app).at(surface);
}

/**
 * The root field an operation answers to, `undefined` when the app serves no such operation.
 * Ex: `rootFieldOf(app, { address: 'post', op: 'list' })` is `posts`.
 */
export function rootFieldOf(
  app: AppLike,
  { address, op }: FrondCall,
  surface?: string,
): string | undefined {
  const served = app.operationsFor(address, surface)?.get(op);

  return served && ServedOperation.rootFieldOf(op, upperFirst(address), served);
}

/** Execute a query against the app's own operations. */
export async function executeOn(
  app: AppLike,
  { surface, state, ...document }: AppQuery,
): Promise<ExecutionResult> {
  return GraphQLRun.publicResult(
    await new GraphQLRun(schemaOf(app, surface), state).execute(document),
  );
}

/** GraphQL's door over one schema, for an app that answers it on a route of its own. */
export function graphqlDoor(schema: GraphQLSchema): GraphQLDoor {
  return new GraphQLDoor(schema);
}

/**
 * The surface a GraphQL path selects.
 * Ex: `/graphql/public` → `public`.
 */
export function graphqlSurfaceOf(path: string, mountPath?: string): string | undefined {
  return GraphQLRequest.surfaceIn(path, mountPath);
}

/** What GraphQL answers to a `POST` or a `GET` on its path, or `undefined` for any other request. */
export async function answer(
  app: AppLike & Pick<App, 'answer'>,
  request: Request,
  state: () => Promise<Record<string, unknown>>,
): Promise<Response | undefined> {
  const received = new GraphQLRequest(request);
  if (!received.isAddressed() || !AppSchemas.for(app).surfaces.includes(received.surface))
    return undefined;

  const result = await app.answer(
    graphqlDoor(schemaOf(app, received.surface)),
    received.received(await state()),
  );
  if (result.status === 200) return responseOf(result);

  const {
    errors: [first],
  } = result.data as { errors: { message: string }[] };

  return responseOf({
    ...result,
    data: { message: first!.message, ...(result.data as Record<string, unknown>) },
  });
}
