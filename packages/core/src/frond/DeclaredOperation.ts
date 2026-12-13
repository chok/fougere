import { FieldSet, lowerFirst, type SchemaView, type TypeNode } from '@fougere/schema';
import { Markers } from '../extension/Markers.js';
import type { ErrorCode } from '../wire/ErrorCode.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { Param } from '../wire/Param.js';
import type { TypeRef } from '../wire/TypeRef.js';

type Primitive = 'string' | 'number' | 'boolean';

/**
 * A type no value stands for, kept as it is written: a refusal quotes it.
 * Ex: `{ raw: '{ carrier: string }' }`.
 */
export interface RawType {
  raw: string;
  /** The first thing in it that is not data: its path and its type. */
  notData?: string;
}

/**
 * What a parameter is: a schema, a field of an entity, a primitive or a list of them, or a type core has a marker for.
 * Ex: `Post`, `[Post, 'title']`, `'string'`, `Create(Post)`, `State`.
 */
export type DeclaredType = SchemaView | readonly [SchemaView, string] | readonly [SchemaView | Primitive | RawType] | Primitive | TypeNode | RawType;

/** A parameter, required unless it says otherwise. */
export type DeclaredParam = DeclaredType | { type: DeclaredType; optional?: true; nullable?: true };

/**
 * What an operation answers: one, several, or a type core has a marker for — `optional` when there may be none.
 * Ex: `Post`, `[Post]`, `Page(Post)`, `{ type: Post, optional: true }`, `'boolean'`.
 */
export type DeclaredOutput = Exclude<DeclaredParam, readonly [SchemaView, string]>;

/**
 * An operation written by hand: what TypeScript erases of its method.
 * Ex: `publish: { params: { id: [Post, 'id'] }, output: Post }`.
 */
export interface DeclaredOperation {
  /** Every parameter, in the order the method takes them. */
  params: Record<string, DeclaredParam>;
  /** What the request body is judged against, when several parameters could be it, or none. */
  input?: SchemaView;
  output?: DeclaredOutput;
  /** What it refuses. The scan follows the `throw`s; a list written here is taken as stated. */
  errors?: ErrorCode[];
  description?: string;
}

export const isDeclaredOperation = (value: unknown): value is DeclaredOperation =>
  typeof value === 'object' && value !== null && 'params' in value;

export const isTypeNode = (value: unknown): value is TypeNode =>
  value !== null && (typeof value === 'object' || typeof value === 'function')
  && typeof (value as Partial<TypeNode>).of === 'string' && Array.isArray((value as Partial<TypeNode>).args);

const isRaw = (type: object): type is RawType => typeof (type as RawType).raw === 'string';

interface Written {
  type: DeclaredType;
  optional?: true;
  nullable?: true;
}

function unwrapped(declared: DeclaredParam): Written {
  const wrapped = typeof declared === 'object' && declared !== null && !Array.isArray(declared) && 'type' in declared;

  return wrapped ? declared as Written : { type: declared as DeclaredType };
}

/** The type as a signature carries it, and the body it states. */
interface Read {
  type: TypeRef;
  body?: SchemaView;
}

function readType(type: DeclaredType): Read {
  if (typeof type === 'string') return { type: { raw: type, name: type } };
  if (isTypeNode(type)) return readNode(type);
  if (Array.isArray(type)) {
    if (type.length === 2) return { type: fieldRef(type as unknown as readonly [SchemaView, string]) };
    const { type: each } = readType(type[0] as DeclaredType);

    return { type: { ...each, raw: `${each.raw}[]`, array: true } };
  }
  if (isRaw(type)) return { type: { raw: type.raw, name: type.raw } };
  const schema = type as SchemaView;

  return { type: { raw: schema.name, name: schema.name }, body: schema };
}

function readNode({ of, args }: TypeNode): Read {
  const raw = args.length > 0 ? `${of}<${args.map((one) => one.name).join(', ')}>` : of;
  const marker = Markers.resolve(of);
  const part = marker.listens || marker.value ? undefined : marker.request?.(...args);
  if (part && 'body' in part) return { type: { raw, name: args[0]?.name ?? of, sent: true }, body: part.body };
  if (part && 'field' in part) return { type: { ...fieldRef(part.field, part.designates), raw } };

  return { type: { raw, name: of, ...(args.length > 0 ? { generics: args.map(({ name }) => ({ raw: name, name })) } : {}) } };
}

const SPELLED: Record<string, Primitive> = { number: 'number', integer: 'number', boolean: 'boolean' };

function fieldRef([entity, field]: readonly [SchemaView, string], designates?: true): TypeRef {
  const declared = entity.getFields()[field];
  if (!declared) throw new Error(`${entity.name} has no field '${field}', so [${entity.name}, '${field}'] names nothing.`);
  const shape = declared.shape as { type?: string };

  return {
    raw: `${entity.name}['${field}']`,
    name: SPELLED[shape.type ?? ''] ?? 'string',
    field: { entity: entity.name, name: field },
    ...(designates || FieldSet.of(entity.getFields()).primary === field ? { identifies: entity.name } : {}),
  };
}

type Answer = Pick<OperationContract, 'output' | 'cardinality'>;

/** What TypeScript knows nothing of, and says no more about how many. */
const UNTOLD = new Set(['unknown', 'any']);

const isSchema = (value: unknown): value is SchemaView => typeof (value as Partial<SchemaView>).getFields === 'function';

function answerOf(output: DeclaredOutput | undefined): Answer {
  if (output === undefined) return { cardinality: 'none' };
  const { type, optional, nullable } = unwrapped(output);
  const one = optional || nullable ? 'maybe' : 'one';

  if (typeof type === 'string') return { cardinality: 'none' };
  if (Array.isArray(type)) return { ...(isSchema(type[0]) ? { output: type[0] } : {}), cardinality: 'many' };
  if (isTypeNode(type)) {
    const answer = Markers.resolve(type.of).answer;
    if (!answer) throw new Error(`${type.of} is no answer: an operation takes it, and answers a schema, [schema] or Page(schema).`);
    const { schema, cardinality } = answer(...type.args);

    return { ...(schema ? { output: schema } : {}), cardinality };
  }
  if (isRaw(type)) return { cardinality: UNTOLD.has(type.raw) ? 'none' : one };

  return { output: type as SchemaView, cardinality: one };
}

function returnTypeOf(output: DeclaredOutput): TypeRef {
  const { type, optional, nullable } = unwrapped(output);

  return { ...readType(type).type, ...(optional ? { undefined: true } : {}), ...(nullable ? { nullable: true } : {}) };
}

/** The parameters of an operation that could each be its body, by name: one is, several are for the author to settle. */
export function bodiesOf(params: DeclaredOperation['params'], collected: ReadonlySet<string> = NONE): Map<string, SchemaView> {
  return new Map(Object.entries(params).flatMap(([name, declared]) => {
    const { type, body } = readType(unwrapped(declared).type);
    const filled = !type.sent && collected.has(lowerFirst(type.name));

    return body && !filled ? [[name, body] as const] : [];
  }));
}

const NONE: ReadonlySet<string> = new Set();

/** The contract of an operation, from what is stated of it; `collected` names the types a collector of its frond fills. */
export function contractOf(name: string, operation: DeclaredOperation, collected: ReadonlySet<string> = NONE): OperationContract {
  const params: Param[] = Object.entries(operation.params).map(([param, declared]) => {
    const { type, optional, nullable } = unwrapped(declared);

    return {
      name: param,
      type: { ...readType(type).type, ...(nullable ? { nullable: true } : {}) },
      ...(optional ? { optional: true } : {}),
    };
  });
  const bodies = [...bodiesOf(operation.params, collected).values()];
  if (bodies.length > 1 && !operation.input) throw new Error(`${name} takes ${bodies.length} request bodies, and a request has one.`);
  const input = operation.input ?? bodies[0];
  const { output } = operation;
  const raw = output === undefined ? undefined : unwrapped(output).type;

  return {
    signature: {
      name,
      params,
      ...(output === undefined ? {} : { returnType: returnTypeOf(output) }),
      ...(typeof raw === 'object' && isRaw(raw) && raw.notData ? { notData: raw.notData } : {}),
      ...(operation.description ? { description: operation.description } : {}),
    },
    ...(input ? { input } : {}),
    ...answerOf(output),
    ...(operation.errors ? { errors: operation.errors } : {}),
    ...(operation.description ? { description: operation.description } : {}),
  };
}
