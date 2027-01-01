import type { Reason } from '@fougere/core';
import type { AppLike } from './AppLike.js';
import { AppRoutes } from './AppRoutes.js';
import { RestPath } from './RestPath.js';
import type { RouteDefinition } from './RouteDefinition.js';

/** One row of the canonical table, in the form this facade matches against. */
export interface Matchable {
  /** `route.path` split once: a literal segment, or `:name` to capture. */
  segments: string[];
  route: RouteDefinition;
}

export type RouteMatch =
  | { kind: 'match'; route: RouteDefinition; params: Record<string, string> }
  /** The path is served, the verb is not — the answer that used to be a mutation. */
  | { kind: 'method-not-allowed'; allow: string[] }
  /** Not a Fougère path at all: the app's own `/api/*` handlers must still see it. */
  | null;

interface Row {
  path: RestPath;
  route: RouteDefinition;
}

/** The routes an app serves, and which one a request asks for. */
export class RouteTable {
  private static readonly byApp = new WeakMap<object, RouteTable>();

  readonly rows: readonly Matchable[];

  private readonly paths: readonly Row[];

  constructor(routes: readonly RouteDefinition[]) {
    this.paths = routes.map((route) => ({ path: new RestPath(route.path), route }));
    this.rows = this.paths.map(({ path, route }) => ({
      segments: [...path.segments],
      route,
    }));
  }

  static for(app: AppLike): RouteTable {
    const table = RouteTable.byApp.get(app) ?? new RouteTable(new AppRoutes(app).all);
    RouteTable.byApp.set(app, table);

    return table;
  }

  /** Path first, method second, which is what makes a 405 possible; the path naming the most segments wins. */
  match(method: string, path: string): RouteMatch {
    const requested = RestPath.segmentsOf(path);
    const matches = this.paths.flatMap(({ path: served, route }) => {
      const params = served.valuesIn(requested);

      return params ? [{ params, route, openness: served.parameters.length }] : [];
    });
    if (matches.length === 0) return null;

    const least = Math.min(...matches.map(({ openness }) => openness));
    const candidates = matches.filter(({ openness }) => openness === least);
    const asked = candidates.find(({ route }) => route.method === method);
    if (asked) return { kind: 'match', route: asked.route, params: asked.params };

    return {
      kind: 'method-not-allowed',
      allow: [...new Set(candidates.map(({ route }) => route.method))].sort(),
    };
  }

  /** The operations that answer one address: the first would, and the others never. */
  conflicts(): Reason[] {
    const byAddress = Map.groupBy(
      this.paths,
      ({ path, route }) => `${route.method} ${path.pattern}`,
    );

    return [...byAddress.values()]
      .filter((rows) => rows.length > 1)
      .map((rows) => {
        const operations = rows.map(
          ({ route }) => `${route.address}.${route.operationName}`,
        );
        const [{ route }] = rows as [Row];

        return {
          code: 'rest-route-taken',
          subject: `${route.method} ${route.path}`,
          message:
            `${operations.join(' and ')} answer the same REST address. Give one of them its own in the frond.config.ts of its frond:\n` +
            `  operations: { '${operations.at(-1)}': { rest: { path: '/…' } } }`,
        };
      });
  }
}
