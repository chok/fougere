import type { DeclaredError } from '@fougere/core';
import {
  BootError,
  type Dependency,
  type Extended,
  type OperationsMap,
  type PresenterFieldMeta,
} from '@fougere/core/descriptor';
import {
  WrittenType,
  type DeclaredOperation,
  type DeclaredParam,
  type DeclaredParams,
  type DeclaredType,
} from '@fougere/core/node';
import {
  ANONYMOUS_SCHEMA_NAME,
  Card,
  type SchemaView,
  type TypeNode,
} from '@fougere/schema';
import { OperationSource } from '../operation/OperationSource.js';
import { Origin } from '../program/Origin.js';
import type { Imports } from './Imports.js';

/** What one file of a frond declares, as the text an author writes of it. */
export class ClassWriter {
  constructor(
    private readonly imports: Imports,
    private readonly filePath: string,
  ) {}

  /** `['Repository', _0]`: the type and its arguments, an entity among them imported. */
  dependency(dependency: SchemaView | Dependency): string {
    if (typeof dependency === 'string') return this.value(dependency);
    if (typeof dependency === 'function') return this.importedName(dependency);

    return `[${(dependency as readonly (SchemaView | Dependency)[]).map((one) => this.dependency(one)).join(', ')}]`;
  }

  /** `[Collect, _1]`: what a class is built on. */
  base(classes: Extended): string {
    return `[${classes.map((one) => this.schema(one as unknown as SchemaView)).join(', ')}]`;
  }

  /** The operations of a handler: `publish: { params: { id: Primary(_0) }, output: _0 }`, a line each. */
  operations(operations: OperationsMap, indent: string): string {
    const entries = [...operations].flatMap(([name, contract]) => {
      const operation = OperationSource.operationOf(contract);

      return operation ? [`${name}: ${this.operation(operation)}`] : [];
    });

    return `{\n${indent}  ${entries.join(`,\n${indent}  `)},\n${indent}}`;
  }

  /** The parameters of a method, by name: `{ id: Primary(_0), state: State }`. */
  params(params: DeclaredParams): string {
    const entries = Object.entries(params).map(
      ([name, param]) => `${name}: ${this.param(param)}`,
    );

    return entries.length > 0 ? `{ ${entries.join(', ')} }` : '{}';
  }

  /** `{ name: 'items', output: [_2] }`. */
  computedField({ name, isPrivate, output, params = {} }: PresenterFieldMeta): string {
    const parts = [
      `name: ${this.value(name)}`,
      ...(isPrivate ? ['isPrivate: true'] : []),
      ...(output === undefined ? [] : [`output: ${this.param(output)}`]),
      ...(Object.keys(params).length > 0 ? [`params: ${this.params(params)}`] : []),
    ];

    return `{ ${parts.join(', ')} }`;
  }

  /** `{ missing: [UnauthorizedError] }`: what each method of a class refuses. */
  errorsByMethod(errors: Readonly<Record<string, readonly DeclaredError[]>>): string {
    return `{ ${Object.entries(errors)
      .map(([method, refused]) => `${method}: ${this.errors(refused)}`)
      .join(', ')} }`;
  }

  private errors(errors: readonly DeclaredError[]): string {
    return `[${errors.map((error) => this.error(error)).join(', ')}]`;
  }

  /** An error by its class, one of Fougere's under the name `@fougere/core` gives it. */
  private error(error: DeclaredError): string {
    const origin = typeof error === 'function' ? Origin.for(error) : undefined;
    if (!origin) return this.value(error);
    const { name, from } = this.imports.packageFactoryOf(error as object) ?? {};

    return name && from === '@fougere/error'
      ? this.imports.fromPackage(name, '@fougere/core')
      : this.imports.byName(error as object, origin.filePath, origin.name);
  }

  private operation({ params, output, errors, description }: DeclaredOperation): string {
    const parts = [
      `params: ${this.params(params)}`,
      ...(output === undefined ? [] : [`output: ${this.param(output)}`]),
      ...(errors ? [`errors: ${this.errors(errors)}`] : []),
      ...(description ? [`description: ${this.value(description)}`] : []),
    ];

    return `{ ${parts.join(', ')} }`;
  }

  private param(param: DeclaredParam): string {
    if (typeof param !== 'object' || Array.isArray(param) || !('type' in param))
      return this.type(param as DeclaredType);
    const { type, optional, nullable } = param;

    return `{ type: ${this.type(type)}${optional ? ', optional: true' : ''}${nullable ? ', nullable: true' : ''} }`;
  }

  private type(type: DeclaredType): string {
    if (typeof type === 'string') return this.value(type);
    if (WrittenType.isMarker(type)) return this.markerText(type);
    if (Array.isArray(type))
      return `[${type.map((one) => this.type(one as DeclaredType)).join(', ')}]`;
    if ('raw' in type) return this.value(type);
    if ('shape' in type)
      return `${this.imports.fromPackage('oneOf', '@fougere/core')}(${type.shape.enum!.map((one) => this.value(one)).join(', ')})`;

    return this.schema(type as SchemaView);
  }

  /** A type written as a value, by the function of its package that writes it: `Create(_0)`. */
  private markerText(type: TypeNode): string {
    const args = type.args.map((schema) => this.schema(schema)).join(', ');
    const factory = this.imports.packageFactoryOf(type);
    if (!factory || (factory.isCall && !args))
      return `{ of: ${this.value(type.of)}, args: [${args}] }`;
    const name = this.imports.fromPackage(factory.name, factory.from);

    return factory.isCall ? `${name}(${args})` : name;
  }

  /** An entity or a view by its own name, which a container key is spelled with. */
  private importedName(schema: SchemaView): string {
    const origin = Origin.for(schema);

    return (
      this.imports.nameOf(schema) ??
      (origin
        ? this.imports.byName(schema, origin.filePath, origin.name)
        : this.schema(schema))
    );
  }

  /** A schema by the name it is imported under, by the derivation that made it, or by its card when nothing names it. */
  private schema(schema: SchemaView): string {
    const entries =
      this.imports.nameOf(schema) ??
      this.derivationText(schema) ??
      this.byClassName(schema) ??
      this.cardText(schema);
    if (entries) return entries;

    throw new BootError({
      code: 'schema-unnamed',
      message:
        'fronds.ts cannot be written: an unnamed schema is used here. Give it a class name, or use Partial<X>.',
      filePath: this.filePath,
    });
  }

  private byClassName(schema: SchemaView): string | undefined {
    const { name } = schema;
    if (!name) return undefined;
    const value = this.imports.valueOf(name);
    if (value) return this.imports.nameOf(value);
    const origin = Origin.for(schema);

    return name === ANONYMOUS_SCHEMA_NAME
      ? undefined
      : this.imports.byName(
          schema,
          origin?.filePath ?? this.filePath,
          origin?.name ?? name,
        );
  }

  private cardText(schema: SchemaView): string | undefined {
    const card = Card.fromSchema(schema);
    if (!schema.derivation) {
      return `${this.imports.fromPackage('Card', '@fougere/core')}.fromDescriptor(${this.value({ ...card.descriptor, title: undefined })}).toSchema()`;
    }
    const source = card.origin?.from ?? card.descriptor.title;
    const sourceEntity = source ? this.imports.valueOf(source) : undefined;

    return sourceEntity && `${this.imports.nameOf(sourceEntity)}.partial()`;
  }

  /** `_0.pick('id', 'title').partial()`: what cuts a view from an entity already imported. */
  private derivationText(schema: SchemaView): string | undefined {
    const { derivation } = schema;
    const source = derivation && this.imports.nameOf(derivation.source);
    if (!derivation || !source) return undefined;

    const sourceNames = new Map(
      Object.entries(derivation.nameOf).flatMap(([sourceName, name]) =>
        name ? [[name, sourceName] as const] : [],
      ),
    );
    const fields = Object.keys(schema.getFields()).map((name) => ({
      name,
      sourceName: sourceNames.get(name),
    }));
    if (
      !fields.every(
        (field): field is { name: string; sourceName: string } =>
          field.sourceName !== undefined,
      )
    )
      return undefined;

    const isWhole = Object.keys(derivation.source.getFields()).length === fields.length;
    const renamed = fields.filter(({ name, sourceName }) => name !== sourceName);

    return (
      source +
      (isWhole
        ? ''
        : `.pick(${fields.map(({ sourceName }) => this.value(sourceName)).join(', ')})`) +
      (renamed.length > 0
        ? `.rename(${this.value(Object.fromEntries(renamed.map(({ name, sourceName }) => [sourceName, name])))})`
        : '') +
      (schema.getOpts().patch ? '.partial()' : '')
    );
  }

  private value(value: unknown): string {
    return JSON.stringify(value ?? null);
  }
}
