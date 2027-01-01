import type { App } from '@fougere/core';
import { OpenApi } from './openapi/OpenApi.js';
import type { OpenApiDocument } from './openapi/OpenApiDocument.js';
import { HttpRequest } from './request/HttpRequest.js';
import { RestDoor } from './request/RestDoor.js';
import type { AppLike } from './route/AppLike.js';
import { AppRoutes } from './route/AppRoutes.js';
import type { GenerateRoutesOptions } from './route/GenerateRoutesOptions.js';
import type { RouteDefinition } from './route/RouteDefinition.js';
import { RouteTable, type Matchable } from './route/RouteTable.js';

/** The REST routes of an app — one per operation, per address served. */
export function generateRoutes(
  app: AppLike,
  options?: GenerateRoutesOptions,
): RouteDefinition[] {
  return new AppRoutes(app, options).all;
}

/** The same routes as a router reads them, computed once per app. */
export function tableOf(app: AppLike): readonly Matchable[] {
  return RouteTable.for(app).rows;
}

/** What this process serves on REST, as OpenAPI 3.1. */
export function openApiOf(app: AppLike): OpenApiDocument {
  return new OpenApi(app).document;
}

/** REST's door for one route, for an app that answers it on an address of its own. */
export function restDoor(route: RouteDefinition): RestDoor {
  return new RestDoor(route);
}

/** What REST answers to the request, or `undefined` when its path is not REST's. */
export async function answer(
  app: App,
  request: Request,
  state: () => Promise<Record<string, unknown>>,
): Promise<Response | undefined> {
  return new HttpRequest(app, request, state).answer();
}
