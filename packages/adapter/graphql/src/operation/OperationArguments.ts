import {
  anchorOf,
  LIST_OPTION_KEYS,
  LIST_OPTION_SHAPES,
  ListQuery,
  Logger,
  type InvocationContext,
} from '@fougere/core';
import { Schema, Shapes, Visibility, type Shape } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import { InputType } from '../type/InputType.js';
import { ShapeTypes } from '../type/ShapeTypes.js';
import type { ServedOperation } from './ServedOperation.js';

const PAGINATION = 'pagination';
const INPUT = 'input';

const PRIMITIVES: Record<string, Shape> = {
  string: { type: 'string' },
  number: { type: 'number' },
  boolean: { type: 'boolean' },
};

interface Parameter {
  name: string;
  shape: Shape;
  required: boolean;
}

/** What a root field takes: its parameters, its input, the fields it filters on, and how it is paged. */
export class OperationArguments {
  private readonly types: ShapeTypes;
  private readonly parameters: Parameter[];
  private readonly input?: { type: any; required: boolean };
  private readonly criteria: [string, Shape][];
  private readonly isPaged: boolean;

  constructor(
    private readonly draft: SchemaDraft,
    private readonly operation: ServedOperation,
  ) {
    this.types = new ShapeTypes(draft, 'input');
    this.parameters = this.readParameters();
    this.input = this.readInput();
    const usedNames = new Set([
      ...this.parameters.map(({ name }) => name),
      ...(this.takes('input') ? [INPUT] : []),
    ]);
    this.isPaged = this.takes('query') && !usedNames.has(PAGINATION);
    this.criteria = this.readCriteria(usedNames);
  }

  /** The arguments as Pothos declares them. */
  define(t: any): Record<string, any> {
    const criteriaOwner = this.criteriaOwner();

    return {
      ...Object.fromEntries(
        this.parameters.map(({ name, shape, required }) => [
          name,
          t.arg({ type: this.types.typeFor(shape), required }),
        ]),
      ),
      ...(this.input?.type ? { [INPUT]: t.arg(this.input) } : {}),
      ...Object.fromEntries(
        this.criteria.map(([name, shape]) => [
          name,
          t.arg({
            type: this.types.ofField(shape, name, criteriaOwner),
            required: false,
          }),
        ]),
      ),
      ...(this.isPaged ? { [PAGINATION]: t.arg({ type: this.pagination() }) } : {}),
    };
  }

  /** The call these argument values make. */
  invocation(
    values: Record<string, unknown>,
    state: Record<string, unknown>,
  ): InvocationContext {
    const valuesOf = (names: readonly string[]) =>
      Object.fromEntries(
        names
          .filter((name) => values[name] !== undefined)
          .map((name) => [name, values[name]]),
      );
    const where = valuesOf(this.criteria.map(([name]) => name));
    const paging = this.isPaged
      ? Object.entries(values[PAGINATION] ?? {}).filter(([, value]) => value !== null)
      : [];

    return {
      params: valuesOf(this.parameters.map(({ name }) => name)),
      query: {
        ...Object.fromEntries(paging),
        ...(Object.keys(where).length > 0 ? { where } : {}),
      },
      input: this.takes('input') ? this.readBlanks(values[INPUT]) : undefined,
      state,
    };
  }

  /** A field left out of a creation is one left blank. */
  private readBlanks(value: unknown): unknown {
    const { input } = this.operation.meta;
    if (!input || input.getOpts().patch || typeof value !== 'object' || value === null)
      return value;

    return new Visibility(input.getFields()).withBlanks(value as Record<string, unknown>);
  }

  private takes(kind: 'input' | 'query'): boolean {
    return this.bindingOf(kind) !== undefined;
  }

  private bindingOf(kind: 'input' | 'query') {
    return this.operation.meta.binding?.find(({ source }) => source.kind === kind);
  }

  private typeOf(parameter: string) {
    return this.operation.meta.signature.params.find(({ name }) => name === parameter)
      ?.type;
  }

  private readParameters(): Parameter[] {
    return (this.operation.meta.binding ?? []).flatMap(({ name, optional, source }) => {
      if (source.kind !== 'param') return [];
      const type = this.typeOf(name);
      const shape = source.shape ?? PRIMITIVES[type?.name ?? ''] ?? PRIMITIVES.string!;

      return [
        {
          name,
          shape,
          required: !optional && !type?.nullable && !Shapes.isNullable(shape),
        },
      ];
    });
  }

  private readInput(): { type: any; required: boolean } | undefined {
    const binding = this.bindingOf('input');
    const { input } = this.operation.meta;
    if (!binding || !input) return undefined;

    const { config, inputPrefix, name } = this.operation;
    const type = this.typeOf(binding.name);
    const isSentByCaller = type?.sent === true || name === 'create' || name === 'update';
    const fields = isSentByCaller
      ? new Visibility(input.getFields()).input
      : input.getFields();

    return {
      type: new InputType(this.draft, {
        name: `${inputPrefix}Input`,
        owner: config.inputOwner?.(input) ?? inputPrefix,
        schema: Schema.fromFields({
          fields,
          opts: { patch: input.getOpts().patch ?? false },
        }),
      }).register(),
      required: !binding.optional && !type?.nullable,
    };
  }

  private readCriteria(usedNames: ReadonlySet<string>): [string, Shape][] {
    const { output } = this.operation.meta;
    const fields = this.takes('query') ? new ListQuery(output).criteria : {};
    if (this.isPaged && Object.hasOwn(fields, PAGINATION)) {
      new Logger('graphql').warn(
        `'${this.operation.rootField}' cannot be filtered by the field \`${PAGINATION}\`: ` +
          'GraphQL takes how a list is paged and sorted under that name.',
      );
    }

    return Object.entries(fields).filter(
      ([name]) => !usedNames.has(name) && name !== PAGINATION,
    );
  }

  private criteriaOwner(): string {
    const {
      config,
      inputPrefix,
      meta: { output },
    } = this.operation;
    const isEntity = output !== undefined && anchorOf(output) === output;

    return (isEntity ? config.inputOwner?.(output) : undefined) ?? inputPrefix;
  }

  private pagination(): any {
    return this.draft.shared('pagination', () => {
      this.draft.nameType('Pagination', 'how a list is paged and sorted');

      return this.draft.inputType('Pagination', (t) =>
        Object.fromEntries(
          LIST_OPTION_KEYS.flatMap((name) => {
            const shape = LIST_OPTION_SHAPES[name];

            return shape ? [[name, t.field({ type: this.types.typeFor(shape) })]] : [];
          }),
        ),
      );
    });
  }
}
