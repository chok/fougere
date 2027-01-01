import {
  type Field,
  type Fields,
  Lifecycle,
  Role,
  type SchemaView,
  type Shape,
  Shapes,
  Visibility,
} from '@fougere/schema';
import { LIST_OPTION_KEYS, LIST_OPTION_SHAPES } from '../storage/ListOptions.js';
import type { BindingSource } from '../wire/binding.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { OperationContract } from '../wire/OperationContract.js';
import { ListQuery } from './ListQuery.js';

/** One value a caller gives an operation. */
export interface CallField {
  name: string;
  /** Where it belongs in the call: a parameter, the body, or how a list is paged, sorted and filtered. */
  part: 'parameter' | 'body' | 'list';
  shape?: Shape;
  isRequired: boolean;
  description?: string;
  /** What the server writes when nothing is given. */
  default?: unknown;
}

/**
 * What a caller gives an operation, one name each, for a door that asks for them one by one.
 * Ex: `post.update` takes `id`, then each field a caller may change, none of them required.
 */
export class CallFields {
  readonly all: readonly CallField[];

  private readonly sources: readonly BindingSource[];

  constructor(private readonly contract: OperationContract) {
    this.sources = (contract.binding ?? []).map(({ source }) => source);
    const fields = [...this.parameters, ...this.body, ...this.list];
    this.all = fields.filter(
      ({ name }, at) => fields.findIndex((one) => one.name === name) === at,
    );
  }

  get takesList(): boolean {
    return this.sources.some(({ kind }) => kind === 'query');
  }

  get takesBody(): boolean {
    return this.sources.some(({ kind }) => kind === 'input' || kind === 'event');
  }

  /** The call these values make, each text read as what its field is; a name it does not know is left to the judge. */
  invocation(values: Readonly<Record<string, unknown>>): InvocationContext {
    const parameters = new Set(
      this.all.flatMap(({ name, part }) => (part === 'parameter' ? [name] : [])),
    );
    const given = Object.entries(values);
    const others = given.filter(([name]) => !parameters.has(name));
    const isQuery = this.takesList;
    const input = Object.fromEntries(
      others.map(([name, value]) => [name, Shapes.fromQuery(this.shapeOf(name), value)]),
    );

    return {
      params: {},
      query: Object.fromEntries(
        isQuery ? given : given.filter(([name]) => parameters.has(name)),
      ),
      input: isQuery ? undefined : this.withBlanks(input),
      state: {},
    };
  }

  /** A flag left out is a field left blank, when the call creates. */
  private withBlanks(values: Record<string, unknown>): Record<string, unknown> {
    const { input } = this.contract;

    return !input || !this.takesBody || input.getOpts().patch
      ? values
      : new Visibility(input.getFields()).withBlanks(values);
  }

  private shapeOf(name: string): Shape | undefined {
    return this.contract.input?.getFields()[name]?.shape;
  }

  private get parameters(): CallField[] {
    return (this.contract.binding ?? []).flatMap(({ source, optional }) =>
      source.kind === 'param'
        ? [
            {
              name: source.name,
              part: 'parameter' as const,
              shape: source.shape,
              isRequired: !optional,
            },
          ]
        : [],
    );
  }

  private get body(): CallField[] {
    const { input } = this.contract;
    if (!input || !this.takesBody) return [];

    return Object.entries(CallFields.writtenIn(input)).map(([name, field]) => ({
      name,
      part: 'body' as const,
      shape: field.shape,
      description: field.shape?.description,
      ...(input.getOpts().patch
        ? { isRequired: false }
        : {
            isRequired: CallFields.isRequired(field),
            default: new Lifecycle(field).create?.value,
          }),
    }));
  }

  private get list(): CallField[] {
    if (!this.takesList) return [];
    const options = LIST_OPTION_KEYS.map((name): [string, Shape | undefined] => [
      name,
      LIST_OPTION_SHAPES[name],
    ]).filter(([, shape]) => shape);
    const criteria = Object.entries(new ListQuery(this.contract.output).criteria);

    return [...options, ...criteria].map(([name, shape]) => ({
      name,
      part: 'list' as const,
      shape,
      isRequired: false,
      description: shape?.description,
    }));
  }

  /** The fields a caller writes, or the primary alone when it writes none: naming a row is then the whole request. */
  static writtenIn(schema: SchemaView): Fields {
    const fields = schema.getFields();
    const { patch } = schema.getOpts();
    const written = Object.entries(new Visibility(fields).input).filter(
      ([, field]) =>
        new Role(field).relation?.kind !== 'many' &&
        !(patch && new Lifecycle(field).update === 'forbidden'),
    );
    if (written.length > 0) return Object.fromEntries(written);

    return Object.fromEntries(
      Object.entries(fields).filter(([, field]) => new Role(field).primary),
    );
  }

  static isRequired(field: Field): boolean {
    return new Role(field).primary || !field.canBeEmpty();
  }
}
