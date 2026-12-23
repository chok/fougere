import { BadRequestError, type App, type Reason } from '@fougere/core';
import { generateRoutes, type RouteDefinition } from './RouteDefinition.js';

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

const tables = new WeakMap<App, Matchable[]>();

/** The table, per frond. */
export function tableOf(app: App): Matchable[] {
  const cached = tables.get(app);
  if (cached) return cached;

  const table = generateRoutes(app).map((route) => ({ segments: route.path.split('/').filter(Boolean), route }));

  tables.set(app, table);

  return table;
}

/** The segments of a request path, an empty one kept where it stands: `/posts//publish` is not `/posts/publish`. */
export function segmentsOf(path: string): string[] {
  const segments = path.split('/').slice(1);

  return segments.at(-1) === '' ? segments.slice(0, -1) : segments;
}

function paramsOf(row: Matchable, segments: string[]): Record<string, string> | null {
  if (row.segments.length !== segments.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < segments.length; i++) {
    const pattern = row.segments[i]!;
    if (pattern.startsWith(':')) {
      if (segments[i] === '') return null;
      params[pattern.slice(1)] = decoded(segments[i]!);
    }
    else if (pattern !== segments[i]) return null;
  }

  return params;
}

function decoded(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch (cause) {
    throw new BadRequestError(`'${segment}' is not a valid part of an address.`, { cause });
  }
}

/** The operations that answer one address: the first would, and the others never. */
export function sharedRoutes(app: App): Reason[] {
  const byAddress = Map.groupBy(tableOf(app), ({ route }) => `${route.method} ${route.path.replace(/:\w+/g, ':')}`);

  return [...byAddress.values()].filter((rows) => rows.length > 1).map((rows) => {
    const operations = rows.map(({ route }) => `${route.address}.${route.operationName}`);

    return {
      code: 'rest-route-taken',
      subject: `${rows[0]!.route.method} ${rows[0]!.route.path}`,
      message: `${operations.join(' and ')} answer the same REST address. Give one of them its own in the frond.config.ts of its frond:\n`
        + `  operations: { '${operations.at(-1)}': { rest: { path: '/…' } } }`,
    };
  });
}

function openness(row: Matchable): number {
  return row.segments.filter((s) => s.startsWith(':')).length;
}

/** Path first, method second — a router's order, and what makes a 405 possible at all. */
export function matchRoute(table: Matchable[], method: string, segments: string[]): RouteMatch {
  const matches = table
    .map((row) => ({ row, params: paramsOf(row, segments) }))
    .filter((m): m is { row: Matchable; params: Record<string, string> } => m.params !== null);

  if (matches.length === 0) return null;

  const best = Math.min(...matches.map((m) => openness(m.row)));
  const candidates = matches.filter((m) => openness(m.row) === best);

  const matched = candidates.find((m) => m.row.route.method === method);
  if (matched) return { kind: 'match', route: matched.row.route, params: matched.params };

  return {
    kind: 'method-not-allowed',
    allow: [...new Set(candidates.map((m) => m.row.route.method as string))].sort(),
  };
}
