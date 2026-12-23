import { upperFirst, Field, Schema, Visibility } from '@fougere/schema';
import type SchemaBuilder from '@pothos/core';
import type { SchemaView, Shape } from '@fougere/schema';
import { anchorOf, criteriaOf, LIST_OPTION_KEYS, LIST_OPTION_SHAPES, Logger, Page, type InvocationContext } from '@fougere/core';
import type { Signature } from '@fougere/core/descriptor';
import type { OperationMeta } from './OperationMeta.js';
import { enumTypeFor, fieldToInput } from './fieldTypes.js';
import { registerInput, registerObjectType } from './registerTypes.js';
import { claimTypeName } from './typeNames.js';
import { claimRootField, rootFieldOf, serveKind } from './rootFields.js';

export interface OperationsConfig {
  /** The handler address in PascalCase used to name root fields. */
  name: string;
  /**
   * The frond-qualified address used to name inputs and lists, defaulting to `name`.
   * Ex: `ShopCatalog`.
   */
  typeName?: string;
  /** GraphQL entity type ref (from registerType). */
  type: any;
  /** Handler facade — each op receives InvocationContext. */
  facade: Record<string, Function>;
  /** Operations metadata from scanner (signature + resolved schemas). */
  operations: Map<string, OperationMeta>;
  /**
   * Who is registering, named when two ops claim one root field.
   * Ex: `catalog/ChapterHandler`.
   */
  origin?: string;
  /** The GraphQL type that owns an input view's enums, if the view comes from an entity. */
  inputOwner?: (view: SchemaView) => string | undefined;
  /** The GraphQL type for a schema an operation declares as its return. */
  viewType?: (view: SchemaView, opName: string) => any;
}

function operationIsQuery(
  name: string,
  resolved?: OperationMeta['kind'],
): boolean {
  if (!resolved) {
    throw new Error(
      `GraphQL cannot project '${name}' without its resolved operation kind. `
      + 'Pass the EffectiveOperation table produced by core.',
    );
  }

  return resolved === 'query';
}

const PRIMITIVES: Record<string, Shape> = {
  string: { type: 'string' },
  number: { type: 'number' },
  boolean: { type: 'boolean' },
};

const PAGINATION = 'pagination';

const LIST_OPTIONS = LIST_OPTION_KEYS.flatMap((name) => {
  const shape = LIST_OPTION_SHAPES[name];

  return shape ? [{ name, type: shape.type }] : [];
});

const paginations = new WeakMap<object, any>();

function paginationOf(builder: InstanceType<typeof SchemaBuilder>): any {
  const known = paginations.get(builder);
  if (known) return known;

  claimTypeName(builder, 'Pagination', 'how a list is paged and sorted');
  const type = (builder as any).inputType('Pagination', {
    fields: (field: any) => Object.fromEntries(LIST_OPTIONS.map(({ name, type: kind }) =>
      [name, kind === 'integer' ? field.int() : kind === 'boolean' ? field.boolean() : field.string()])),
  });
  paginations.set(builder, type);

  return type;
}

function argumentFields(field: any): any {
  const { int, float, string, boolean, intList, floatList, stringList, booleanList } = field.arg;

  return { int, float, string, boolean, intList, floatList, stringList, booleanList, field: field.arg };
}

function argumentsOf(
  signature: Signature,
  operation: OperationMeta,
  builder: InstanceType<typeof SchemaBuilder>,
  operationName: string,
  config: OperationsConfig,
) {
  const bindings = operation.binding ?? [];
  const types = new Map(signature.params.map(({ name, type }) => [name, type]));
  const parameters = bindings.filter(({ source }) => source.kind === 'param');
  const input = bindings.find(({ source }) => source.kind === 'input');
  const takesOptions = bindings.some(({ source }) => source.kind === 'query');
  const parameterNames = new Set([...parameters.map(({ name }) => name), ...(input ? ['input'] : [])]);
  const pages = takesOptions && !parameterNames.has(PAGINATION);
  const filtered = takesOptions && operation.output ? criteriaOf(operation.output) : {};
  const criteria = Object.entries(filtered).filter(([name]) => !parameterNames.has(name) && name !== PAGINATION);
  if (pages && Object.hasOwn(filtered, PAGINATION)) {
    new Logger('graphql').warn(`'${rootFieldOf(operationName, config.name, operation)}' cannot be filtered by the field \`${PAGINATION}\`: `
      + 'GraphQL takes how a list is paged and sorted under that name.');
  }

  const nameBase = `${upperFirst(operationName)}${config.typeName ?? config.name}`;
  let inputType: any;
  if (input && operation.input) {
    const isSentByCaller = types.get(input.name)?.sent === true || operationName === 'create' || operationName === 'update';
    const fields = isSentByCaller ? Visibility.of(operation.input.getFields()).input : operation.input.getFields();
    inputType = registerInput(builder, {
      name: `${nameBase}Input`,
      owner: config.inputOwner?.(operation.input) ?? nameBase,
      schema: Schema.of({ fields, opts: { patch: operation.input.getOpts().patch ?? false } }),
    });
  }

  const criteriaOwner = (operation.output && anchorOf(operation.output) === operation.output ? config.inputOwner?.(operation.output) : undefined) ?? nameBase;

  const defineArguments = (field: any): Record<string, any> => {
    const definitions: Record<string, any> = {};

    for (const { name, optional, source } of parameters) {
      const type = types.get(name);
      const shape = (source as { shape?: Shape }).shape ?? PRIMITIVES[type?.name ?? 'string'] ?? PRIMITIVES.string!;
      const isOptional = optional || type?.nullable === true;
      definitions[name] = fieldToInput(argumentFields(field), new Field({ shape }, name), isOptional);
    }

    if (input && inputType) {
      definitions.input = field.arg({ type: inputType, required: !input.optional && !types.get(input.name)?.nullable });
    }

    for (const [name, shape] of criteria) {
      definitions[name] = fieldToInput(argumentFields(field), new Field({ shape }, name), true, undefined,
        (values) => enumTypeFor(builder, criteriaOwner, name, values));
    }
    if (pages) definitions[PAGINATION] = field.arg({ type: paginationOf(builder) });

    return definitions;
  };

  const buildInvocation = (values: Record<string, unknown>, context: any): InvocationContext => {
    const params: Record<string, unknown> = {};
    const query: Record<string, unknown> = {};
    for (const { name } of parameters) {
      if (values[name] !== undefined) params[name] = values[name];
    }
    const where = Object.fromEntries(criteria.flatMap(([name]) => (values[name] === undefined ? [] : [[name, values[name]]])));
    if (pages) Object.assign(query, Object.fromEntries(Object.entries(values[PAGINATION] ?? {}).filter(([, value]) => value !== null)));
    if (Object.keys(where).length > 0) query.where = where;

    return { params, query, input: input ? values.input : undefined, state: context?.state ?? {} };
  };

  return { defineArguments, buildInvocation };
}


const ANSWERED_SCALARS: Record<string, string> = { boolean: 'Boolean', number: 'Float', string: 'String' };

interface OutputType {
  type: any;
  isList: boolean;
  nullable: boolean;
  serialized?: boolean;
}

function resolveOutputType(
  sig: Signature,
  config: OperationsConfig,
  meta?: OperationMeta,
  opName?: string,
): OutputType {
  const rt = sig.returnType;
  const nullable = rt?.nullable === true || rt?.undefined === true || meta?.cardinality === 'maybe';
  const many = rt?.array === true || meta?.cardinality === 'many';

  const scalar = rt && ANSWERED_SCALARS[rt.name];
  if (scalar) return { type: rt.array ? [scalar] : scalar, isList: false, nullable };
  if (rt?.name === 'void') return { type: 'Boolean', isList: false, nullable: true };

  const declared = meta?.output && opName && config.viewType
    ? config.viewType(meta.output, opName)
    : undefined;
  if (meta?.cardinality === 'page') return { type: declared ?? config.type, isList: true, nullable: false };
  if (!declared && (rt || !config.type)) {
    return { type: many ? ['String'] : 'String', isList: false, nullable, serialized: true };
  }
  const type = declared ?? config.type;

  if (many) {
    return { type: [type], isList: false, nullable: false };
  }

  return { type, isList: false, nullable };
}

function serializedAnswer(result: unknown): unknown {
  if (Array.isArray(result)) return result.map(serializedAnswer);
  if (result === null || result === undefined) return null;

  return typeof result === 'string' ? result : JSON.stringify(result);
}


/** Register a handler's GraphQL operations from its signatures. */
export function registerOperations(builder: InstanceType<typeof SchemaBuilder>, config: OperationsConfig): void {
  const pages = new Map<unknown, any>();
  const pageOf = (rowType: any, opName: string): any => {
    const known = pages.get(rowType);
    if (known) return known;
    const owner = `${config.typeName ?? config.name}${rowType === config.type ? '' : upperFirst(opName)}`;
    const type = registerObjectType(builder, `${owner}List`, {
      items:     { type: [rowType] },
      total:     { type: 'int', nullable: true },
      endCursor: { type: 'string', nullable: true },
      hasMore:   { type: 'boolean', nullable: true },
    });
    pages.set(rowType, type);

    return type;
  };

  for (const [opName, meta] of config.operations) {
    if (typeof config.facade[opName] !== 'function') {
      throw new Error(
        `GraphQL EffectiveOperation table exposes '${opName}' but its facade does not.`,
      );
    }

    const sig = meta.signature;
    if (!sig) continue;

    const fieldName = rootFieldOf(opName, config.name, meta);
    claimRootField(builder, fieldName, `${config.origin ?? config.name}.${opName}`);
    const { defineArguments, buildInvocation } = argumentsOf(sig, meta, builder, opName, config);

    const output = resolveOutputType(sig, config, meta, opName);
    const outputType = output.isList ? pageOf(output.type, opName) : output.type;

    const fieldDef = (t: any) => ({
      [fieldName]: t.field({
        type: outputType,
        nullable: output.nullable,
        args: defineArguments(t),
        ...(meta.description && { description: meta.description }),
        resolve: async (_: unknown, values: Record<string, unknown>, context: any) => {
          const invocation = buildInvocation(values, context);
          const result = await config.facade[opName]!(invocation);

          if (output.serialized) return serializedAnswer(result);

          return output.isList ? Page.of(result) : result;
        },
      }),
    });

    if (operationIsQuery(opName, meta.kind)) {
      serveKind(builder, 'query');
      (builder as any).queryFields(fieldDef);
    } else {
      serveKind(builder, 'command');
      (builder as any).mutationFields(fieldDef);
    }
  }
}
