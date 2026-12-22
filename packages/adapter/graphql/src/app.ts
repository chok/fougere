import SchemaBuilder from '@pothos/core';
import { graphql, type ExecutionResult, type GraphQLSchema } from 'graphql';
import { Fronds } from '@fougere/core';
import { registerAll } from './auto-register.js';
import { publicResult } from './publicResult.js';
import { servesKind } from './rootFields.js';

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

type AppLike = Parameters<typeof registerAll>[1];

const schemas = new WeakMap<object, Map<string | undefined, GraphQLSchema>>();

/** The surfaces the fronds this process serves declare, the default one first as `undefined`. */
export function surfacesOf(app: AppLike): (string | undefined)[] {
  const servedHere = Fronds.list(app.fronds as never, app.remotes).servedHere();
  const declared = servedHere.flatMap((frond) => frond.handlers.flatMap((handler) => frond.surfacesOf(handler)));

  return [...new Set([undefined, ...declared])];
}

/** The schema of a surface the app declares, derived and kept; any other name is refused. */
export function schemaOf(app: AppLike, surface?: string): GraphQLSchema {
  const perApp = schemas.get(app as object) ?? new Map<string | undefined, GraphQLSchema>();
  schemas.set(app as object, perApp);

  const built = perApp.get(surface);
  if (built) return built;
  if (!surfacesOf(app).includes(surface)) throw new Error(`No frond declares the surface '${surface}'.`);

  const builder = new SchemaBuilder({});
  builder.queryType({});
  registerAll(builder as never, app, surface ? { surface } : undefined);
  if (servesKind(builder, 'command')) builder.mutationType({});
  if (!servesKind(builder, 'query')) builder.queryFields((fields) => ({
    _empty: fields.boolean({ nullable: true, description: 'Nothing is read here: every operation is a mutation.', resolve: () => null }),
  }));

  const schema = builder.toSchema() as GraphQLSchema;
  perApp.set(surface, schema);

  return schema;
}

/** Execute a query against the app's own operations. */
export async function executeOn(app: AppLike, request: AppQuery): Promise<ExecutionResult> {
  return publicResult(await graphql({
    schema: schemaOf(app, request.surface),
    source: request.query,
    variableValues: request.variables,
    operationName: request.operationName,
    contextValue: { state: request.state ?? {} },
  }));
}
