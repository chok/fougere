import { FieldSet, type SchemaView, type TypeNode } from '@fougere/schema';
import { Markers } from '../extension/Markers.js';
import type { ErrorCode } from '../wire/ErrorCode.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { Param } from '../wire/Param.js';
import type { TypeRef } from '../wire/TypeRef.js';

/**
 * What a parameter is: a schema, a field of an entity, a primitive, or a type core has a marker for.
 * Ex: `Post`, `[Post, 'title']`, `'string'`, `Create(Post)`, `State`.
 */
export type DeclaredType = SchemaView | readonly [SchemaView, string] | 'string' | 'number' | 'boolean' | TypeNode;

/**
 * What an operation answers: one, several, or a type core has a marker for — `optional` when there may be none.
 * Ex: `Post`, `[Post]`, `Page(Post)`, `{ type: Post, optional: true }`, `'boolean'`.
 */
export type DeclaredOutput = SchemaView | 'string' | 'number' | 'boolean' | readonly [SchemaView] | TypeNode | { type: SchemaView; optional: true };

/** A parameter, required unless it says otherwise. */
export type DeclaredParam = DeclaredType | { type: DeclaredType; optional: true };

/**
 * An operation written by hand: what TypeScript erases of its method.
 * Ex: `publish: { params: { id: [Post, 'id'] }, output: Post }`.
 */
export interface DeclaredOperation {
  /** Every parameter, in the order the method takes them. */
  params: Record<string, DeclaredParam>;
  /** What the request body is judged against, when no parameter says it. */
  input?: SchemaView;
  output?: DeclaredOutput;
  /** What it refuses. The scan follows the `throw`s; a list written here is taken as stated. */
  errors?: ErrorCode[];
  description?: string;
}

export const isDeclaredOperation = (value: unknown): value is DeclaredOperation =>
  typeof value === 'object' && value !== null && 'params' in value;

const isTypeNode = (value: unknown): value is TypeNode =>
  value !== null && (typeof value === 'object' || typeof value === 'function')
  && typeof (value as Partial<TypeNode>).of === 'string' && Array.isArray((value as Partial<TypeNode>).args);

/** A parameter as the signature carries it, and the body it states. */
interface Read {
  type: TypeRef;
  body?: SchemaView;
}

function readType(type: DeclaredType): Read {
  if (typeof type === 'string') return { type: { raw: type, name: type } };
  if (isTypeNode(type)) return readNode(type);
  if (Array.isArray(type)) return { type: fieldRef(type as readonly [SchemaView, string]) };
  const { name } = type as SchemaView;

  return { type: { raw: name, name } };
}

function readNode({ of, args }: TypeNode): Read {
  const raw = args.length > 0 ? `${of}<${args.map((one) => one.name).join(', ')}>` : of;
  const marker = Markers.resolve(of);
  const part = marker.listens || marker.value ? undefined : marker.request?.(...args);
  if (part && 'body' in part) return { type: { raw, name: args[0]?.name ?? of, sent: true }, body: part.body };
  if (part && 'field' in part) return { type: { ...fieldRef(part.field, part.designates), raw } };

  return { type: { raw, name: of, ...(args.length > 0 ? { generics: args.map(({ name }) => ({ raw: name, name })) } : {}) } };
}

function fieldRef([entity, field]: readonly [SchemaView, string], designates?: true): TypeRef {
  const declared = entity.getFields()[field];
  if (!declared) throw new Error(`${entity.name} has no field '${field}', so [${entity.name}, '${field}'] names nothing.`);
  const shape = declared.shape as { type?: string };

  return {
    raw: `${entity.name}['${field}']`,
    name: typeof shape.type === 'string' ? shape.type : 'string',
    field: { entity: entity.name, name: field },
    ...(designates || FieldSet.of(entity.getFields()).primary === field ? { identifies: entity.name } : {}),
  };
}

function answerOf(output: DeclaredOutput | undefined): Pick<OperationContract, 'output' | 'cardinality'> {
  if (output === undefined || typeof output === 'string') return { cardinality: 'none' };
  if (Array.isArray(output)) return { output: output[0] as SchemaView, cardinality: 'many' };
  if (isTypeNode(output)) {
    const answer = Markers.resolve(output.of).answer;
    if (!answer) throw new Error(`${output.of} is no answer: an operation takes it, and answers a schema, [schema] or Page(schema).`);
    const { schema, cardinality } = answer(...output.args);

    return { output: schema, cardinality };
  }
  if ('optional' in output) return { output: output.type, cardinality: 'maybe' };

  return { output: output as SchemaView, cardinality: 'one' };
}

/** The contract the scan would have read off the method, from what the author stated. */
export function contractOf(name: string, operation: DeclaredOperation): OperationContract {
  const bodies: SchemaView[] = [];
  const params: Param[] = Object.entries(operation.params).map(([param, declared]) => {
    const optional = typeof declared === 'object' && declared !== null && !Array.isArray(declared) && 'optional' in declared;
    const { type, body } = readType(optional ? (declared as { type: DeclaredType }).type : declared as DeclaredType);
    if (body) bodies.push(body);

    return { name: param, type, ...(optional ? { optional: true } : {}) };
  });
  if (bodies.length > 1) throw new Error(`${name} takes ${bodies.length} request bodies, and a request has one.`);
  const input = operation.input ?? bodies[0];

  return {
    signature: { name, params, ...(typeof operation.output === 'string' ? { returnType: { raw: operation.output, name: operation.output } } : {}), ...(operation.description ? { description: operation.description } : {}) },
    ...(input ? { input } : {}),
    ...answerOf(operation.output),
    ...(operation.errors ? { errors: operation.errors } : {}),
    ...(operation.description ? { description: operation.description } : {}),
  };
}
