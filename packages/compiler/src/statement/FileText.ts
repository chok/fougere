import { BootError, type Dependency, type Extended, type OperationsMap } from '@fougere/core/descriptor';
import { isTypeNode, type DeclaredOperation, type DeclaredParam, type DeclaredParams, type DeclaredType } from '@fougere/core/node';
import { ANONYMOUS_SCHEMA_NAME, Card, type SchemaView, type TypeNode } from '@fougere/schema';
import { Declared } from '../operation/Declared.js';
import { Origin } from '../program/Origin.js';
import type { Imports } from './Imports.js';

/** What one file of a frond declares, as the text an author writes of it. */
export class FileText {
  constructor(private readonly imports: Imports, private readonly filePath: string) {}

  /** `['Repository', _0]`: the type and its arguments, an entity among them imported. */
  dependency(asked: SchemaView | Dependency): string {
    if (typeof asked === 'string') return this.value(asked);
    if (typeof asked === 'function') return this.named(asked);

    return `[${(asked as readonly (SchemaView | Dependency)[]).map((one) => this.dependency(one)).join(', ')}]`;
  }

  /** `[Collect, _1]`: what a class is built on. */
  extended(classes: Extended): string {
    return `[${classes.map((one) => this.schema(one as unknown as SchemaView)).join(', ')}]`;
  }

  /** The operations of a handler: `publish: { params: { id: Primary(_0) }, output: _0 }`, a line each. */
  operations(operations: OperationsMap, indent: string): string {
    const written = [...operations].flatMap(([name, contract]) => {
      const operation = Declared.operationOf(contract);

      return operation ? [`${name}: ${this.operation(operation)}`] : [];
    });

    return `{\n${indent}  ${written.join(`,\n${indent}  `)},\n${indent}}`;
  }

  /** The parameters of a method, by name: `{ id: Primary(_0), state: State }`. */
  params(params: DeclaredParams): string {
    const written = Object.entries(params).map(([name, declared]) => `${name}: ${this.param(declared)}`);

    return written.length > 0 ? `{ ${written.join(', ')} }` : '{}';
  }

  private operation({ params, output, errors, description }: DeclaredOperation): string {
    const refused = errors?.map((error) => (typeof error === 'string' ? this.value(error) : `{ code: ${this.value(error.code)}, family: ${this.value(error.family)} }`));
    const parts = [
      `params: ${this.params(params)}`,
      ...(output === undefined ? [] : [`output: ${this.param(output)}`]),
      ...(refused ? [`errors: [${refused.join(', ')}]`] : []),
      ...(description ? [`description: ${this.value(description)}`] : []),
    ];

    return `{ ${parts.join(', ')} }`;
  }

  private param(declared: DeclaredParam): string {
    if (typeof declared !== 'object' || Array.isArray(declared) || !('type' in declared)) return this.type(declared as DeclaredType);
    const { type, optional, nullable } = declared;

    return `{ type: ${this.type(type)}${optional ? ', optional: true' : ''}${nullable ? ', nullable: true' : ''} }`;
  }

  private type(type: DeclaredType): string {
    if (typeof type === 'string') return this.value(type);
    if (isTypeNode(type)) return this.marked(type);
    if (Array.isArray(type)) return `[${type.map((one) => this.type(one as DeclaredType)).join(', ')}]`;
    if ('raw' in type) return this.value(type);
    if ('shape' in type) return `${this.imports.fromPackage('oneOf', '@fougere/core')}(${type.shape.enum!.map((one) => this.value(one)).join(', ')})`;

    return this.schema(type as SchemaView);
  }

  /** A type written as a value, by the function of its package that writes it: `Create(_0)`. */
  private marked(type: TypeNode): string {
    const args = type.args.map((schema) => this.schema(schema)).join(', ');
    const behind = this.imports.packageBehind(type);
    if (!behind || (behind.isCall && !args)) return `{ of: ${this.value(type.of)}, args: [${args}] }`;
    const name = this.imports.fromPackage(behind.name, behind.from);

    return behind.isCall ? `${name}(${args})` : name;
  }

  /** An entity or a view by its own name, which a container key is spelled with. */
  private named(schema: SchemaView): string {
    const origin = Origin.of(schema);

    return this.imports.nameOf(schema) ?? (origin ? this.imports.named(schema, origin.filePath, origin.name) : this.schema(schema));
  }

  /** A schema by the name it is imported under, by the derivation that made it, or by its card when nothing names it. */
  private schema(schema: SchemaView): string {
    const written = this.imports.nameOf(schema) ?? this.derived(schema) ?? this.byClassName(schema) ?? this.unnamed(schema);
    if (written) return written;

    throw new BootError({
      code: 'schema-unnamed',
      message: 'fronds.ts cannot be written: an unnamed schema is used here. Give it a class name, or use Partial<X>.',
      filePath: this.filePath,
    });
  }

  private byClassName(schema: SchemaView): string | undefined {
    const { name } = schema;
    if (!name) return undefined;
    const imported = this.imports.valueOf(name);
    if (imported) return this.imports.nameOf(imported);
    const origin = Origin.of(schema);

    return name === ANONYMOUS_SCHEMA_NAME ? undefined : this.imports.named(schema, origin?.filePath ?? this.filePath, origin?.name ?? name);
  }

  private unnamed(schema: SchemaView): string | undefined {
    const card = Card.fromSchema(schema);
    if (!schema.derivation) {
      return `${this.imports.fromPackage('Card', '@fougere/core')}.fromDescriptor(${this.value({ ...card.descriptor, title: undefined })}).toSchema()`;
    }
    const source = card.origin?.from ?? card.descriptor.title;
    const from = source ? this.imports.valueOf(source) : undefined;

    return from && `${this.imports.nameOf(from)}.partial()`;
  }

  /** `_0.pick('id', 'title').partial()`: what cuts a view from an entity already imported. */
  private derived(schema: SchemaView): string | undefined {
    const { derivation } = schema;
    const source = derivation && this.imports.nameOf(derivation.source);
    if (!derivation || !source) return undefined;

    const sourceNames = new Map(Object.entries(derivation.nameOf).flatMap(([there, here]) => (here ? [[here, there] as const] : [])));
    const fields = Object.keys(schema.getFields()).map((here) => ({ here, there: sourceNames.get(here) }));
    if (!fields.every((field): field is { here: string; there: string } => field.there !== undefined)) return undefined;

    const isWhole = Object.keys(derivation.source.getFields()).length === fields.length;
    const renamed = fields.filter(({ here, there }) => here !== there);

    return source
      + (isWhole ? '' : `.pick(${fields.map(({ there }) => this.value(there)).join(', ')})`)
      + (renamed.length > 0 ? `.rename(${this.value(Object.fromEntries(renamed.map(({ here, there }) => [there, here])))})` : '')
      + (schema.getOpts().patch ? '.partial()' : '');
  }

  private value(value: unknown): string {
    return JSON.stringify(value ?? null);
  }
}
