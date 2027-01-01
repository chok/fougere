import { Card, type Entity, type FieldDescriptor } from '@fougere/schema';
import type { CardOp } from '@fougere/core/contract';
import {
  AppClient,
  FieldLabel,
  type CallInput,
  type FormField,
} from '@fougere/app/client';
import { AdminForm } from './AdminForm.js';
import type { ResourceSettings } from './ResourceSettings.js';

type Resolve = (name: string) => Entity | undefined;

/** A command beyond the five every resource shares: what it asks for, and how its answers become a call. */
export class AdminAction {
  readonly name: string;

  readonly label: string;

  /** What it does, in the words of its method. */
  readonly description?: string;

  readonly confirm?: string;

  /** Its parameter that names a row; absent when it is about none. */
  readonly rowParameter?: string;

  private readonly body?: AdminForm;

  private readonly parameters: AdminForm;

  constructor(
    private readonly address: string,
    operation: CardOp,
    resolve: Resolve,
    settings: ResourceSettings = {},
  ) {
    const setting = settings.operations?.[operation.name];
    const parameters = operation.params.filter(({ from }) => from === 'param');
    const row = parameters.find(({ identifies }) => identifies !== undefined);
    const asked = parameters.filter((parameter) => parameter !== row);

    this.name = operation.name;
    this.label = setting?.label ?? FieldLabel.words(operation.name);
    this.description = operation.description;
    this.confirm = setting?.confirm;
    this.rowParameter = row?.name;
    this.body =
      operation.input &&
      new AdminForm(
        Card.fromDescriptor(operation.input).toSchema(resolve),
        operation.name,
      );
    this.parameters = new AdminForm(
      AdminAction.entityOf(
        asked.map(({ name, schema, optional }) => ({
          name,
          schema,
          isRequired: !optional,
        })),
      ),
      operation.name,
    );
  }

  get fields(): readonly FormField[] {
    return [...this.parameters.fields, ...(this.body?.fields ?? [])];
  }

  /** Whether something is asked before it runs. */
  asks(): boolean {
    return this.confirm !== undefined || this.fields.length > 0;
  }

  isLong(field: FormField): boolean {
    return this.parameters.isLong(field);
  }

  run(
    client: AppClient,
    values: Record<string, unknown>,
    row?: string | number,
  ): Promise<unknown> {
    const named = new Set(this.parameters.fields.map(({ name }) => name));
    const split = (isParameter: boolean) =>
      Object.fromEntries(
        Object.entries(values).filter(([name]) => named.has(name) === isParameter),
      );
    const call: CallInput = {
      params: {
        ...this.parameters.payload(split(true)),
        ...(this.rowParameter && row !== undefined
          ? { [this.rowParameter]: String(row) }
          : {}),
      },
      ...(this.body ? { input: this.body.payload(split(false)) } : {}),
    };

    return client.send({ address: this.address, op: this.name }, call);
  }

  private static entityOf(
    parameters: readonly {
      name: string;
      schema?: FieldDescriptor;
      isRequired: boolean;
    }[],
  ): Entity {
    const properties = Object.fromEntries(
      parameters.map(({ name, schema, isRequired }) => [
        name,
        {
          ...(schema ?? { type: 'string' }),
          ...(isRequired ? {} : { 'x-fougere': { lifecycle: { create: 'optional' } } }),
        } as FieldDescriptor,
      ]),
    );

    return Card.fromDescriptor({
      type: 'object',
      properties,
      required: parameters.filter(({ isRequired }) => isRequired).map(({ name }) => name),
      'x-fougere-version': 1,
      'x-fougere-vendor': 'fougere',
    }).toSchema();
  }
}
