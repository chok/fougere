import { LIST_OPTION_KEYS, LIST_OPTION_SHAPES, ListQuery } from '@fougere/core';
import { Card, upperFirst } from '@fougere/schema';
import type { OperationMeta } from '../route/OperationMeta.js';
import { RestPath } from '../route/RestPath.js';
import type { RouteDefinition } from '../route/RouteDefinition.js';
import { RowChange } from '../route/RowChange.js';
import type { NamedSchemas } from './NamedSchemas.js';
import type { JsonObject } from './OpenApiDocument.js';

const TEXT = { type: 'string' };

/** What a request to a route carries: in its path, in its query and in its body. */
export class OperationParameters {
  private readonly inPath: ReadonlySet<string>;
  private readonly parameters: { name: string; shape?: object; optional: boolean }[];
  private readonly inBody: ReadonlySet<string>;

  constructor(
    private readonly route: RouteDefinition,
    private readonly meta: OperationMeta,
    private readonly schemas: NamedSchemas,
  ) {
    this.inPath = new Set(new RestPath(route.path).parameters);
    this.parameters = (meta.binding ?? []).flatMap(({ source, optional }) =>
      source.kind === 'param' ? [{ ...source, optional }] : [],
    );
    this.inBody = new Set(RowChange.in(meta)?.fields);
  }

  /** Whether the path names a row, which may then be missing. */
  get designatesRow(): boolean {
    return this.inPath.size > 0;
  }

  get outsideBody(): JsonObject[] {
    const own = this.parameters
      .filter(({ name }) => this.inPath.has(name) || !this.inBody.has(name))
      .map(({ name, shape, optional }) => ({
        name,
        in: this.inPath.has(name) ? 'path' : 'query',
        required: this.inPath.has(name) || !optional,
        schema: shape ?? TEXT,
      }));

    return [...own, ...this.inputFields, ...this.listOptions];
  }

  get body(): JsonObject | undefined {
    const { method, operationName } = this.route;
    if (method === 'GET') return undefined;
    if (this.meta.input)
      return OperationParameters.json(
        this.schemas.refOf(this.meta.input, `${upperFirst(operationName)}Input`),
      );

    const fields = this.parameters.filter(({ name }) => this.inBody.has(name));
    if (fields.length === 0) return undefined;

    return OperationParameters.json({
      type: 'object',
      properties: Object.fromEntries(
        fields.map(({ name, shape }) => [name, shape ?? TEXT]),
      ),
      required: fields.filter(({ optional }) => !optional).map(({ name }) => name),
    });
  }

  /** A GET has no body: each field of its input is in the query. */
  private get inputFields(): JsonObject[] {
    if (this.route.method !== 'GET' || !this.meta.input) return [];
    const { properties, required = [] } = Card.fromSchema(this.meta.input).descriptor;

    return Object.entries(properties).map(([name, schema]) => ({
      name,
      in: 'query',
      required: required.includes(name),
      schema,
    }));
  }

  /** How a list is paged and sorted, then a criterion per field no option is named after. */
  private get listOptions(): JsonObject[] {
    const { binding = [], output } = this.meta;
    if (!binding.some(({ source }) => source.kind === 'query')) return [];

    const usedNames = new Set<unknown>(
      [...this.parameters, ...this.inputFields].map(({ name }) => name),
    );
    const options = Object.entries(LIST_OPTION_SHAPES).filter(([, shape]) => shape);
    const criteria = Object.entries(new ListQuery(output).criteria).filter(
      ([name]) => !LIST_OPTION_KEYS.includes(name),
    );

    return [...options, ...criteria]
      .filter(([name]) => !usedNames.has(name))
      .map(([name, schema]) => ({
        name,
        in: 'query',
        required: false,
        schema: { ...schema },
      }));
  }

  private static json(schema: JsonObject): JsonObject {
    return { required: true, content: { 'application/json': { schema } } };
  }
}
