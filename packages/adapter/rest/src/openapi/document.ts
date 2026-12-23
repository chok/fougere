import { ANONYMOUS_SCHEMA_NAME, Card, type SchemaView } from '@fougere/schema';
import { codeOf, criteriaOf, eachOnce, type ErrorCode, errorFrom, familyIn, LIST_OPTION_KEYS, LIST_OPTION_SHAPES, refusalsOf, type TypeRef } from '@fougere/core';
import { statusOf } from '@fougere/http';
import { changeOf, generateRoutes, type AppLike, type RouteDefinition } from '../routes/RouteDefinition.js';
import type { OperationMeta } from '../routes/OperationMeta.js';

type Schema = Record<string, unknown>;

/** OpenAPI 3.1 — the part of it this writes. */
export interface OpenApiDocument {
  openapi: '3.1.0';
  info: { title: string; version: string };
  tags: { name: string }[];
  paths: Record<string, Record<string, Schema>>;
  components: { schemas: Record<string, Schema> };
}

const REFUSAL: Schema = {
  type: 'object',
  properties: {
    code: { type: 'string' },
    message: { type: 'string' },
    details: {},
    id: { type: 'string', description: 'What the logs name this failure by.' },
  },
  required: ['code', 'message'],
};

/** What this process serves on REST, as OpenAPI 3.1, read off its routes. */
export function openApiOf(app: AppLike): OpenApiDocument {
  const schemas: Record<string, Schema> = { Refusal: REFUSAL };
  const named = new Map<SchemaView, string>();
  const refOf = (view: SchemaView, usedAs: string): Schema => {
    let name = named.get(view);
    if (!name) {
      const { 'x-fougere-derived': derived, ...descriptor } = Card.fromSchema(view).descriptor;
      const patch = view.getOpts().patch === true;
      descriptor.properties = writtenBy(descriptor.properties as Record<string, Schema>, patch) as typeof descriptor.properties;
      const shape = JSON.stringify(descriptor);
      name = Object.keys(schemas).find((one) => JSON.stringify(schemas[one]) === shape);
      if (!name) {
        const title = descriptor.title === ANONYMOUS_SCHEMA_NAME ? '' : descriptor.title ?? 'Row';
        const wanted = derived || !title ? title + usedAs : title;
        name = wanted;
        for (let n = 2; schemas[name]; n++) name = `${wanted}${n}`;
        schemas[name] = { ...descriptor, title: name } as unknown as Schema;
      }
      named.set(view, name);
    }

    return { $ref: `#/components/schemas/${name}` };
  };

  const paths: OpenApiDocument['paths'] = {};
  const tags = new Set<string>();
  for (const route of generateRoutes(app)) {
    const meta = app.operationsFor(route.address)?.get(route.operationName);
    if (!meta) continue;
    const frond = app.fronds.find((one) => one.handlers.some((handler) => handler.address === route.address))!.name;
    tags.add(frond);
    const path = route.path.replace(/:(\w+)/g, '{$1}');
    paths[path] = { ...paths[path], [route.method.toLowerCase()]: operationOf(route, meta, frond, refOf) };
  }

  return {
    openapi: '3.1.0',
    info: { title: [...tags].join(', ') || 'API', version: 'unversioned' },
    tags: [...tags].map((name) => ({ name })),
    paths,
    components: { schemas },
  };
}

function operationOf(route: RouteDefinition, meta: OperationMeta, frond: string, refOf: (view: SchemaView, usedAs: string) => Schema): Schema {
  const inPath = new Set([...route.path.matchAll(/:(\w+)/g)].map((match) => match[1]!));
  const params = (meta.binding ?? []).flatMap(({ source, optional }) => (source.kind === 'param' ? [{ ...source, optional }] : []));
  const inBody = new Set(changeOf(meta)?.fields);
  const parameters = params
    .filter((param) => !inBody.has(param.name))
    .map((param) => ({
      name: param.name,
      in: inPath.has(param.name) ? 'path' : 'query',
      required: inPath.has(param.name) || !param.optional,
      schema: param.shape ?? { type: 'string' },
    }));
  const asked = route.method === 'GET' && meta.input ? queryOf(meta.input) : [];
  const taken = new Set([...params, ...asked].map(({ name }) => name as string));
  const lists = (meta.binding ?? []).some(({ source }) => source.kind === 'query');
  const queried = [...asked, ...(lists ? listedBy(meta.output, taken) : [])];

  const operation = route.operationName[0]!.toUpperCase() + route.operationName.slice(1);

  return {
    operationId: `${route.address}.${route.operationName}`,
    tags: [frond],
    ...(meta.description && { description: meta.description }),
    ...(parameters.length + queried.length > 0 && { parameters: [...parameters, ...queried] }),
    ...(route.method === 'GET' ? {} : requestBodyOf(meta, params.filter((param) => inBody.has(param.name)), (view) => refOf(view, `${operation}Input`))),
    responses: responsesOf(route, meta, inPath.size > 0, (view) => refOf(view, `${operation}Output`)),
  };
}

/** What a list reads off its query string: its options, then a criterion per field no option is named after. */
function listedBy(output: SchemaView | undefined, taken: ReadonlySet<string>): Schema[] {
  const options = Object.entries(LIST_OPTION_SHAPES).flatMap(([name, shape]) => (shape ? [[name, shape] as const] : []));
  const criteria = Object.entries(output ? criteriaOf(output) : {}).filter(([name]) => !LIST_OPTION_KEYS.includes(name));

  return [...options, ...criteria]
    .filter(([name]) => !taken.has(name))
    .map(([name, schema]) => ({ name, in: 'query', required: false, schema: { ...schema } }));
}

function queryOf(view: SchemaView): Schema[] {
  const { properties, required = [] } = Card.fromSchema(view).descriptor;

  return Object.entries(properties).map(([name, schema]) => ({ name, in: 'query', required: required.includes(name), schema }));
}

function requestBodyOf(
  meta: OperationMeta,
  carried: { name: string; shape?: object; optional: boolean }[],
  refOf: (view: SchemaView) => Schema,
): Schema {
  if (meta.input) return { requestBody: { required: true, content: { 'application/json': { schema: refOf(meta.input) } } } };
  if (carried.length === 0) return {};

  const schema: Schema = {
    type: 'object',
    properties: Object.fromEntries(carried.map((param) => [param.name, param.shape ?? { type: 'string' }])),
    required: carried.filter((param) => !param.optional).map((param) => param.name),
  };

  return { requestBody: { required: true, content: { 'application/json': { schema } } } };
}

const PRIMITIVES = new Set(['string', 'number', 'boolean']);

/** An answer no schema describes: a primitive is named, anything else is any JSON. */
function valueOf(written: TypeRef | undefined): Schema {
  if (!written) return {};
  const { name, array, nullable, undefined: absent } = written;
  if (!PRIMITIVES.has(name)) return array ? { type: 'array', items: {} } : {};
  if (array) return { type: 'array', items: { type: name } };

  return { type: nullable || absent ? [name, 'null'] : name };
}

function responsesOf(route: RouteDefinition, meta: OperationMeta, designates: boolean, refOf: (view: SchemaView) => Schema): Record<string, Schema> {
  const responses: Record<string, Schema> = {};
  const isRemoval = route.method === 'DELETE' && meta.signature?.returnType?.name === 'boolean';
  const answers = meta.output && meta.cardinality !== 'none' && !isRemoval;
  if (answers) {
    const row = refOf(meta.output!);
    const schema = meta.cardinality === 'page' ? pageOf(row) : meta.cardinality === 'many' ? { type: 'array', items: row } : row;
    responses[String(route.successStatus ?? (route.creates ? 201 : 200))] = { description: 'Answered.', content: { 'application/json': { schema } } };
  } else if (route.answersNothing || isRemoval) {
    responses[String(route.successStatus ?? 204)] = { description: 'Done, nothing to answer.' };
  } else {
    responses[String(route.successStatus ?? 200)] = { description: 'Answered.', content: { 'application/json': { schema: valueOf(meta.signature?.returnType) } } };
  }

  for (const answer of route.responses ?? []) {
    responses[String(answer.status)] = {
      description: 'Answered in the op\'s place by a door middleware.',
      ...(answer.headers && { headers: Object.fromEntries(answer.headers.map((name) => [name, { schema: { type: 'string' } }])) }),
    };
  }

  const missing = designates && (route.method === 'DELETE' || meta.cardinality === 'one' || meta.cardinality === 'maybe');
  const refusals = eachOnce([...refusalsOf({ kind: meta.kind, input: meta.input, errors: meta.errors, remote: meta.placement === 'remote' || (meta.reach?.hops ?? 0) > 0 }), ...(missing ? ['NOT_FOUND'] : [])]);
  const refusedAt = new Map<number, ErrorCode[]>();
  for (const error of refusals) {
    const status = statusOf(errorFrom({ code: codeOf(error), family: familyIn(error) }));
    refusedAt.set(status, [...(refusedAt.get(status) ?? []), codeOf(error)]);
  }
  for (const [status, refused] of refusedAt) {
    responses[String(status)] = {
      description: `Refused: ${refused.join(', ')}.`,
      content: {
        'application/json': {
          schema: { allOf: [{ $ref: '#/components/schemas/Refusal' }, { properties: { code: { enum: refused } } }] },
          example: { code: refused[0], message: 'What was refused, in words.' },
        },
      },
    };
  }

  return responses;
}

function writtenBy(properties: Record<string, Schema>, patch: boolean): Record<string, Schema> {
  return Object.fromEntries(Object.entries(properties).flatMap(([key, property]) => {
    const lifecycle = (property['x-fougere'] as { lifecycle?: { create?: unknown; update?: unknown } } | undefined)?.lifecycle;
    if (patch && lifecycle?.update === 'forbidden') return [];
    const filled = lifecycle?.create === 'now' || (typeof lifecycle?.create === 'object' && lifecycle.create !== null && 'generate' in lifecycle.create);

    return [[key, filled ? { ...property, readOnly: true } : property]];
  }));
}

function pageOf(row: Schema): Schema {
  return {
    type: 'object',
    properties: {
      items: { type: 'array', items: row },
      total: { type: 'integer' },
      hasMore: { type: 'boolean' },
      endCursor: { type: 'string' },
    },
    required: ['items'],
  };
}
