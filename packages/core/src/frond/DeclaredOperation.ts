import { FieldSet, lowerFirst, Shapes, type Field, type SchemaView, type Shape, type TypeNode } from '@fougere/schema';
import { Markers } from '../extension/Markers.js';
import type { ErrorCode } from '../wire/ErrorCode.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { Param } from '../wire/Param.js';
import type { TypeRef } from '../wire/TypeRef.js';
import type { BindingPlan, BindingSource } from '../wire/binding.js';
import type { DeclaredOutput, DeclaredParam, DeclaredParams, DeclaredType, Primitive, RawType } from '../wire/DeclaredType.js';

/**
 * An operation written by hand: what TypeScript erases of its method.
 * Ex: `publish: { params: { id: [Post, 'id'] }, output: Post }`.
 */
export interface DeclaredOperation {
  /** Every parameter, in the order the method takes them. */
  params: DeclaredParams;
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

/** A type read once: how a signature names it, what fills a parameter of it, and the body it states. */
interface Read {
  type: TypeRef;
  from: Filling;
  body?: SchemaView;
}

/** Where a value comes from, before the parameter it fills is named. */
type Filling = DistributiveOmit<BindingSource, 'name'>;
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

function readType(type: DeclaredType): Read {
  if (typeof type === 'string') return { type: { raw: type, name: type }, from: { kind: 'param', shape: { type } } };
  if (isTypeNode(type)) return readNode(type);
  if (isField(type)) return { type: { raw: writtenAs(type.shape), name: primitiveOf(type.shape) }, from: { kind: 'param', shape: type.shape } };
  if (Array.isArray(type)) {
    if (type.length === 2) return readField(type as unknown as readonly [SchemaView, string]);
    const each = readType(type[0] as DeclaredType);

    return { from: each.from.kind === 'param' ? { kind: 'param', shape: { type: 'array', items: each.from.shape } } as Filling : { kind: 'unknown' }, type: { ...each.type, raw: `${each.type.raw}[]`, array: true } };
  }
  if (isRaw(type)) return { type: { raw: type.raw, name: type.raw }, from: { kind: type.raw.includes('{') ? 'input' : 'unknown' } };
  const schema = type as SchemaView;

  return { type: { raw: schema.name, name: schema.name }, from: { kind: 'input' }, body: schema };
}

const isField = (type: object): type is Field => 'shape' in type;

const writtenAs = (shape: Shape): string => shape.enum?.map((one) => JSON.stringify(one)).join(' | ') ?? primitiveOf(shape);

function readNode({ of, args }: TypeNode): Read {
  const marker = Markers.resolve(of);
  const [argument] = args;
  const type: TypeRef = {
    raw: args.length > 0 ? `${of}<${args.map(({ name }) => name).join(', ')}>` : of,
    name: of,
  };
  if (marker.listens) return { type, from: argument ? { kind: marker.answer ? 'pipe' : 'fact', factName: lowerFirst(argument.name) } : { kind: 'unknown' } };
  if (marker.value) return { type, from: { kind: 'value', type: of } };

  const part = marker.request?.(...args);
  if (!part) return { type, from: { kind: 'unknown' } };
  if ('listOptions' in part) return { type, from: { kind: 'query' } };
  if ('field' in part) return { ...readField(part.field, part.designates), type: { ...type, name: spelled(part.field) } };

  return { type: { ...type, name: argument?.name ?? of, sent: true }, from: { kind: 'input' }, body: part.body };
}

const SPELLED: Record<string, Primitive> = { number: 'number', integer: 'number', boolean: 'boolean' };

const primitiveOf = (shape: Shape | undefined): Primitive => SPELLED[String(Shapes.of(shape).base?.type)] ?? 'string';

const spelled = ([entity, field]: readonly [SchemaView, string]): Primitive => primitiveOf(entity.getFields()[field]?.shape);

function readField(written: readonly [SchemaView, string], designates?: true): Read {
  const [entity, name] = written;
  const declared = entity.getFields()[name];
  if (!declared) throw new Error(`${entity.name} has no field '${name}', so [${entity.name}, '${name}'] names nothing.`);
  const field = { entity: entity.name, name };
  const identifies = designates || FieldSet.of(entity.getFields()).primary === name ? { identifies: entity.name } : {};

  return {
    type: { raw: `${entity.name}['${name}']`, name: spelled(written) },
    from: { kind: 'param', shape: declared.shape, field, ...identifies },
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

  if (typeof type === 'string' || isField(type)) return { cardinality: 'none' };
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

/** The types a collector fills, by name: those of a frond, or whatever its scope answers. */
export interface Collected {
  has(typeName: string): boolean;
}

const NONE: Collected = new Set<string>();

/** A collector fills a type by its name, an entity or any class — never what a request sends, `Create<User>`. */
const fills = (collected: Collected, { type, from, body }: Read): boolean =>
  (body !== undefined || from.kind === 'unknown') && !type.sent && collected.has(lowerFirst(type.name));

/** The parameters of an operation that could each be its body, by name: one is, several are for the author to settle. */
export function bodiesOf(params: DeclaredParams, collected: Collected = NONE): Map<string, SchemaView> {
  return new Map(Object.entries(params).flatMap(([name, declared]) => {
    const read = readType(unwrapped(declared).type);

    return read.body && !fills(collected, read) ? [[name, read.body] as const] : [];
  }));
}

/** Where each parameter gets its value, in the order the method takes them. */
export function bindingOf(params: DeclaredParams, collected: Collected = NONE): BindingPlan {
  return Object.entries(params).map(([name, declared]) => {
    const { type, optional, nullable } = unwrapped(declared);
    const read = readType(type);
    const from = fills(collected, read) ? { kind: 'collector' as const, typeName: lowerFirst(read.type.name) } : read.from;

    return { name, source: from.kind === 'param' ? { ...from, ...(nullable ? { shape: Shapes.nullable(from.shape!) } : {}), name } : from, optional: optional ?? false };
  });
}

/** The contract of an operation, from what is stated of it; `collected` names the types a collector of its frond fills. */
export function contractOf(name: string, operation: DeclaredOperation, collected: Collected = NONE): OperationContract {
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
    binding: bindingOf(operation.params, collected),
    ...(input ? { input } : {}),
    ...answerOf(output),
    ...(operation.errors ? { errors: operation.errors } : {}),
    ...(operation.description ? { description: operation.description } : {}),
  };
}
