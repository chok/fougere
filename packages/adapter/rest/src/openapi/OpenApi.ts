import type { AppLike } from '../route/AppLike.js';
import { AppRoutes } from '../route/AppRoutes.js';
import type { OperationMeta } from '../route/OperationMeta.js';
import type { RouteDefinition } from '../route/RouteDefinition.js';
import { NamedSchemas } from './NamedSchemas.js';
import type { JsonObject, OpenApiDocument } from './OpenApiDocument.js';
import { OperationParameters } from './OperationParameters.js';
import { OperationResponses } from './OperationResponses.js';

/** What a process serves on REST, as OpenAPI 3.1, read off its routes. */
export class OpenApi {
  private readonly schemas = new NamedSchemas();
  private readonly tags = new Set<string>();

  constructor(private readonly app: AppLike) {}

  get document(): OpenApiDocument {
    const paths = this.paths();

    return {
      openapi: '3.1.0',
      info: { title: [...this.tags].join(', ') || 'API', version: 'unversioned' },
      tags: [...this.tags].map((name) => ({ name })),
      paths,
      components: { schemas: this.schemas.all },
    };
  }

  private paths(): OpenApiDocument['paths'] {
    const paths: OpenApiDocument['paths'] = {};
    for (const route of new AppRoutes(this.app).all) {
      const meta = this.app.operationsFor(route.address)?.get(route.operationName);
      if (!meta) continue;
      const path = route.path.replace(/:(\w+)/g, '{$1}');
      paths[path] = {
        ...paths[path],
        [route.method.toLowerCase()]: this.operation(route, meta),
      };
    }

    return paths;
  }

  private operation(route: RouteDefinition, meta: OperationMeta): JsonObject {
    const frond = this.app.fronds.find(({ handlers }) =>
      handlers.some(({ address }) => address === route.address),
    )!.name;
    this.tags.add(frond);
    const { outsideBody, body, designatesRow } = new OperationParameters(
      route,
      meta,
      this.schemas,
    );

    return {
      operationId: `${route.address}.${route.operationName}`,
      tags: [frond],
      ...(meta.description && { description: meta.description }),
      ...(outsideBody.length > 0 && { parameters: outsideBody }),
      ...(body && { requestBody: body }),
      responses: new OperationResponses(route, meta, designatesRow, this.schemas)
        .byStatus,
    };
  }
}
