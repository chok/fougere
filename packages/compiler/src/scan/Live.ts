import { BootError, type OperationContract } from '@fougere/core/descriptor';
import { isTypeNode, type DeclaredOperation, type DeclaredParam, type DeclaredParams, type DeclaredType } from '@fougere/core/node';
import { ANONYMOUS_SCHEMA_NAME, Card, type SchemaView } from '@fougere/schema';
import type { Aliases } from './Aliases.js';
import { operationOf } from './operations.js';
import { originOf } from './valueNamed.js';

/** A value that ends up as an import in the module being written. */
export type Live = object;

export const lit = (value: unknown): string => JSON.stringify(value ?? null);

/** An entity or a view by its own name, which a container key is spelled with. */
export function namedRef(schema: SchemaView, declaredIn: string, imports: Aliases): string {
  const origin = originOf(schema);

  return imports.aliasOf(schema) ?? (origin ? imports.named(schema, origin.filePath, origin.name) : schemaRef(schema, declaredIn, imports)!);
}

/** What a schema slot becomes in the generated module. */
export function schemaRef(
  schema: SchemaView | undefined,
  declaredIn: string,
  imports: Aliases,
): string | undefined {
  if (!schema) return undefined;
  const known = imports.aliasOf(schema as Live);
  if (known) return known;

  const derived = derivationOf(schema, imports);
  if (derived) return derived;

  const name = (schema as { name?: string }).name;
  const imported = name ? imports.classNamed(name) : undefined;
  if (imported) return imports.aliasOf(imported)!;
  if (name && name !== ANONYMOUS_SCHEMA_NAME) return imports.named(schema as Live, originOf(schema)?.filePath ?? declaredIn, originOf(schema)?.name ?? name);

  const card = Card.fromSchema(schema);
  if (!schema.derivation) return `${imports.imported('Card', '@fougere/core')}.fromDescriptor(${lit({ ...card.descriptor, title: undefined })}).toSchema()`;
  const source = card.origin?.from ?? card.descriptor.title;
  const from = source ? imports.classNamed(source) : undefined;
  if (from) return `${imports.aliasOf(from)}.partial()`;

  throw new BootError({
    code: 'schema-unnamed',
    message: 'fronds.ts cannot be written: an unnamed schema is used here. Give it a class name, or use Partial<X>.',
    filePath: declaredIn,
  });
}

function derivationOf(schema: SchemaView, imports: Aliases): string | undefined {
  const derivation = schema.derivation;
  const alias = derivation ? imports.aliasOf(derivation.source as Live) : undefined;
  if (!derivation || !alias) return undefined;

  const originOf = new Map(Object.entries(derivation.nameOf).flatMap(([origin, here]) => (here ? [[here, origin] as const] : [])));
  const fields = Object.keys(schema.getFields());
  if (fields.some((field) => !originOf.has(field))) return undefined;

  const kept = fields.map((field) => originOf.get(field)!);
  const renamed = fields.filter((field) => originOf.get(field) !== field);
  const whole = Object.keys(derivation.source.getFields()).length === kept.length;

  return alias
    + (whole ? '' : `.pick(${kept.map(lit).join(', ')})`)
    + (renamed.length ? `.rename(${lit(Object.fromEntries(renamed.map((field) => [originOf.get(field), field])))})` : '')
    + (schema.getOpts().patch ? '.partial()' : '');
}

/** One operation, as an author writes it: `publish: { params: { id: Primary(Post) }, output: Post }`. */
function operationText(name: string, operation: DeclaredOperation, declaredIn: string, imports: Aliases): string {
  const typed = (declared: DeclaredParam): string => paramText(declared, declaredIn, imports);
  const parts = [
    `params: ${paramsText(operation.params, declaredIn, imports)}`,
    ...(operation.output === undefined ? [] : [`output: ${typed(operation.output)}`]),
    ...(operation.errors ? [`errors: [${operation.errors.map((error) => (typeof error === 'string' ? lit(error) : `{ code: ${lit(error.code)}, family: ${lit(error.family)} }`)).join(', ')}]`] : []),
    ...(operation.description ? [`description: ${lit(operation.description)}`] : []),
  ];

  return `${name}: { ${parts.join(', ')} }`;
}

/** The parameters of a method, by name: `{ id: Primary(_0), state: State }`. */
export function paramsText(params: DeclaredParams, declaredIn: string, imports: Aliases): string {
  const written = Object.entries(params).map(([name, declared]) => `${name}: ${paramText(declared, declaredIn, imports)}`);

  return written.length > 0 ? `{ ${written.join(', ')} }` : '{}';
}

function paramText(declared: DeclaredParam, declaredIn: string, imports: Aliases): string {
  if (typeof declared !== 'object' || Array.isArray(declared) || !('type' in declared)) return typeText(declared as DeclaredType, declaredIn, imports);
  const { type, optional, nullable } = declared;

  return `{ type: ${typeText(type, declaredIn, imports)}${optional ? ', optional: true' : ''}${nullable ? ', nullable: true' : ''} }`;
}

function typeText(type: DeclaredType, declaredIn: string, imports: Aliases): string {
  if (typeof type === 'string') return lit(type);
  if (isTypeNode(type)) {
    const args = type.args.map((schema) => schemaRef(schema, declaredIn, imports));

    return imports.typeWriter(type, args.join(', '));
  }
  if (Array.isArray(type)) return `[${type.map((one) => typeText(one as DeclaredType, declaredIn, imports)).join(', ')}]`;
  if ('raw' in type) return lit(type);
  if ('shape' in type) return `${imports.imported('oneOf', '@fougere/core')}(${type.shape.enum!.map(lit).join(', ')})`;

  return schemaRef(type as SchemaView, declaredIn, imports)!;
}

/** The operations of one handler, as its `fronds.ts` writes them. */
export function operationsOf(
  operations: ReadonlyMap<string, OperationContract>,
  declaredIn: string,
  imports: Aliases,
  indent: string,
): string {
  const written = [...operations].flatMap(([name, contract]) => {
    const operation = operationOf(contract);

    return operation ? [operationText(name, operation, declaredIn, imports)] : [];
  });

  return `{\n${indent}  ${written.join(`,\n${indent}  `)},\n${indent}}`;
}
