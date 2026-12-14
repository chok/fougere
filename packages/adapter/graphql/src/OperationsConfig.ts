import { upperFirst } from '@fougere/schema';
import type SchemaBuilder from '@pothos/core';
import { Schema } from '@fougere/schema';
import type { SchemaView } from '@fougere/schema';
import { Visibility } from '@fougere/schema';
import { LIST_OPTION_KEYS, LIST_OPTION_SHAPES, Page, type InvocationContext } from '@fougere/core';
import type { Signature } from '@fougere/core/descriptor';
import type { OperationMeta } from './OperationMeta.js';
import { registerInput, registerObjectType } from './registerTypes.js';
import { claimRootField, rootFieldOf } from './rootFields.js';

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

const PRIMITIVES: Record<string, (t: any, required: boolean) => any> = {
  string: (t, r) => t.arg.string({ required: r }),
  number: (t, r) => t.arg.int({ required: r }),
  boolean: (t, r) => t.arg.boolean({ required: r }),
};

const ARGUMENT_OF_SHAPE: Record<string, (field: any) => any> = {
  integer: (field) => field.arg.int(),
  string: (field) => field.arg.string(),
  boolean: (field) => field.arg.boolean(),
};

const LIST_ARGUMENTS = LIST_OPTION_KEYS.flatMap((name) => {
  const type = LIST_OPTION_SHAPES[name]?.type;

  return typeof type === 'string' && type in ARGUMENT_OF_SHAPE ? [{ name, argument: ARGUMENT_OF_SHAPE[type]! }] : [];
});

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
  const options = takesOptions ? LIST_ARGUMENTS.filter((option) => !parameters.some(({ name }) => name === option.name)) : [];

  let inputType: any;
  if (input && operation.input) {
    const isMutation = operationName === 'create' || operationName === 'update';
    const fields = isMutation ? Visibility.of(operation.input.getFields()).input : operation.input.getFields();
    const inputBase = `${upperFirst(operationName)}${config.typeName ?? config.name}`;
    inputType = registerInput(builder, {
      name: `${inputBase}Input`,
      owner: config.inputOwner?.(operation.input) ?? inputBase,
      schema: Schema.of({ fields, opts: { patch: operationName === 'update' } }),
    });
  }

  const defineArguments = (field: any): Record<string, any> => {
    const definitions: Record<string, any> = {};

    for (const { name, optional } of parameters) {
      const type = types.get(name);
      if (type) definitions[name] = PRIMITIVES[type.name](field, !optional && !type.nullable);
    }

    if (input && inputType) {
      definitions.input = field.arg({ type: inputType, required: !input.optional && !types.get(input.name)?.nullable });
    }

    for (const { name, argument } of options) {
      definitions[name] = argument(field);
    }

    return definitions;
  };

  const buildInvocation = (values: Record<string, unknown>, context: any): InvocationContext => {
    const params: Record<string, unknown> = {};
    const query: Record<string, unknown> = {};
    for (const { name } of parameters) {
      if (values[name] !== undefined) params[name] = values[name];
    }
    for (const { name } of options) {
      if (values[name] !== undefined) query[name] = values[name];
    }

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

  if (meta?.cardinality === 'page') {
    return { type: 'list-wrapper', isList: true, nullable: false };
  }

  const declared = meta?.output && opName && config.viewType
    ? config.viewType(meta.output, opName)
    : undefined;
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
  let listWrapperType: any;
  const listMeta = config.operations.get('list');
  if (listMeta && config.type && typeof config.facade.list === 'function') {
    listWrapperType = registerObjectType(builder, `${config.typeName ?? config.name}List`, {
      items:     { type: [config.type] },
      total:     { type: 'int', nullable: true },
      endCursor: { type: 'string', nullable: true },
      hasMore:   { type: 'boolean', nullable: true },
    });
  }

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
    const isListWrapper = output.type === 'list-wrapper';
    const outputType = isListWrapper ? listWrapperType : output.type;

    const fieldDef = (t: any) => ({
      [fieldName]: t.field({
        type: outputType,
        nullable: output.nullable,
        args: defineArguments(t),
        ...(meta.description && { description: meta.description }),
        resolve: async (_: unknown, values: Record<string, unknown>, context: any) => {
          const invocation = buildInvocation(values, context);
          const result = await config.facade[opName](invocation);

          if (output.serialized) return serializedAnswer(result);

          return isListWrapper ? Page.of(result) : result;
        },
      }),
    });

    if (operationIsQuery(opName, meta.kind)) {
      (builder as any).queryFields(fieldDef);
    } else {
      (builder as any).mutationFields(fieldDef);
    }
  }
}
