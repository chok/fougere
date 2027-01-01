import type { Call } from '../wire/Call.js';
import type { Route } from './Route.js';
import type { RouteRegistry } from './RouteRegistry.js';

/** Restricts which registered routes one dispatch capability may enter. */
export interface RoutePolicy {
  accepts(route: Route): boolean;
  notFound?(call: Call, routes: RouteRegistry): Error | undefined;
}
