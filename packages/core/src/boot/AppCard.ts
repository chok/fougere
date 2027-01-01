import { Card, lowerFirst, type FieldDescriptor, type SchemaView } from '@fougere/schema';
import type { Frond } from '../descriptor/Frond.js';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import type { BindingPlan } from '../wire/binding.js';
import { CARD_FORMAT, type IdentityCard } from '../wire/card/IdentityCard.js';
import type { CardOp } from '../wire/card/CardOp.js';
import type { CardParam } from '../wire/card/CardParam.js';
import { listens } from '../wire/Emit.js';
import type { App } from './App.js';

type CardFrond = IdentityCard['fronds'][number];

/** Who reads a card: a page reads only what it may call. */
type CardReader = 'process' | 'page';

/** What an app says about itself to one audience — the answer to `rpc.discover`. */
export class AppCard {
  private readonly tables: ReadonlyMap<string, SchemaView>;

  private readonly entityNames: ReadonlyMap<unknown, string>;

  private constructor(
    private readonly app: App,
    private readonly surface: string | undefined,
    private readonly reader: CardReader,
  ) {
    this.tables = app.fronds.schemas();
    this.entityNames = new Map<unknown, string>([
      ...[...this.tables].map(([name, schema]) => [schema, name] as const),
      ...app.fronds.flatMap((frond) =>
        frond.entities.map((entity) => [entity.entityClass, entity.name] as const),
      ),
    ]);
  }

  /** Writes the card of an app for one surface and one reader. */
  static write(app: App, surface?: string, reader: CardReader = 'process'): IdentityCard {
    return new AppCard(app, surface, reader).card();
  }

  /** What a page reads: the fronds of this process, and those `elsewhere` in their place. */
  static async forPage(
    app: App,
    surface: string | undefined,
    elsewhere: Promise<CardFrond[]> | undefined,
  ): Promise<IdentityCard> {
    const card = AppCard.write(app, surface, 'page');
    const remote = (await elsewhere) ?? [];
    const names = new Set(remote.map(({ name }) => name));

    return {
      ...card,
      fronds: [...card.fronds.filter(({ name }) => !names.has(name)), ...remote],
    };
  }

  private card(): IdentityCard {
    const fronds = this.app.fronds.filter((frond) => !frond.fromExtension);

    return {
      'x-fougere-card': CARD_FORMAT,
      fronds: fronds.map((frond) => this.frond(frond)),
    };
  }

  private frond(frond: Frond): CardFrond {
    const served = this.addressesOf(frond).map((address) => ({
      name: address,
      operations: this.operationsOf(address),
    }));
    const reached = new Set(
      served
        .flatMap(({ operations }) =>
          operations.flatMap(({ input, output }) => [input, output]),
        )
        .map((view) => this.entityNames.get(view)),
    );

    const surfaces =
      this.surface === undefined && this.reader === 'process' && !frond.isRemote()
        ? frond.surfaceNames()
        : [];

    return {
      name: frond.name,
      ...(surfaces.length > 0 && { surfaces }),
      entities: frond.entities
        .filter((entity) => reached.has(entity.name))
        .map(({ name, entityClass }) => ({
          name,
          schema: Card.fromSchema(entityClass, name).descriptor,
        })),
      facades: served
        .filter(({ operations }) => operations.length > 0)
        .map(({ name, operations }) => ({
          name,
          ops: operations.map((operation) => this.operation(operation)),
        })),
      events:
        this.reader === 'page'
          ? []
          : frond.announcedEvents().map((name) => this.event(name)),
    };
  }

  private addressesOf(frond: Frond): string[] {
    if (frond.isRemote()) return [];
    const answering = frond.handlers.filter((handler) =>
      frond.surfacesOf(handler).includes(this.surface),
    );

    return [...new Set(answering.map((handler) => handler.address))];
  }

  /** What an address serves to this reader; an announcement calls the rest. */
  private operationsOf(address: string): EffectiveOperation[] {
    const operations =
      this.app.facadeFor(address, this.surface) &&
      this.app.operationsFor(address, this.surface);

    return [...(operations?.values() ?? [])].filter(
      (operation) => this.reader === 'process' || !listens(operation),
    );
  }

  private operation({
    name,
    description,
    input,
    output,
    cardinality,
    errors,
    binding,
    kind,
  }: EffectiveOperation): CardOp {
    const heard = binding
      .map(({ source }) => (source.kind === 'event' ? source.eventName : undefined))
      .find((event) => event !== undefined);

    return {
      name,
      ...(description && { description }),
      ...(input && { input: this.describe(input, name) }),
      ...(output && { output: this.describe(output, name) }),
      ...(cardinality && { cardinality }),
      ...(errors?.length
        ? { errors: errors.map(({ code, kind }) => ({ code, kind })) }
        : {}),
      ...(heard && { listens: heard }),
      params: binding.map((bound) => this.param(bound)),
      kind,
    };
  }

  private param({ name, optional, source }: BindingPlan[number]): CardParam {
    return {
      name,
      from: source.kind,
      ...(optional ? { optional } : {}),
      ...(source.kind === 'param'
        ? {
            schema: (this.fieldShape(source.field) ??
              source.shape ?? { type: 'string' }) as FieldDescriptor,
            ...(source.identifies && { identifies: lowerFirst(source.identifies) }),
          }
        : {}),
    };
  }

  private fieldShape(field: { entity: string; name: string } | undefined) {
    return (
      field && this.tables.get(lowerFirst(field.entity))?.getFields()[field.name]?.shape
    );
  }

  private event(name: string): CardFrond['events'][number] {
    const schema = this.tables.get(name);

    return {
      name,
      ...(schema ? { schema: Card.fromSchema(schema, name).descriptor } : {}),
    };
  }

  private describe(schema: SchemaView, operation: string) {
    return Card.fromSchema(schema, this.entityNames.get(schema) ?? operation).descriptor;
  }
}
