import { Card, FieldSet, lowerFirst, type Entity } from '@fougere/schema';
import type { CardOp, IdentityCard } from '@fougere/core/contract';
import { AdminResource } from './AdminResource.js';
import type { ResourceSettings } from './ResourceSettings.js';

type CardFrond = IdentityCard['fronds'][number];

/** The app as the panel shows it: every address whose reads answer rows, read off its card. */
export class AdminModel {
  readonly resources: readonly AdminResource[];

  private readonly entities = new Map<string, Entity>();

  constructor(card: IdentityCard, settings: Record<string, ResourceSettings> = {}) {
    for (const { entities } of card.fronds)
      for (const { name, schema } of entities)
        this.entities.set(name, Card.fromDescriptor(schema).toSchema(this.resolve));
    this.resources = card.fronds.flatMap((frond) => this.resourcesOf(frond, settings));
  }

  find(name: string): AdminResource {
    const resource = this.resources.find((one) => one.name === name);
    if (!resource) throw new Error(`The app serves nothing at '${name}'.`);

    return resource;
  }

  serves(name: string): boolean {
    return this.resources.some((one) => one.name === name && one.serves('findById'));
  }

  /** The resources of the menu, by the frond that holds them: rows nothing names are read under the ones they belong to. */
  byFrond(): [string, AdminResource[]][] {
    return [
      ...Map.groupBy(
        this.resources.filter(
          (resource) => !(resource.isHidden ?? this.isReadUnderAnother(resource)),
        ),
        ({ frond }) => frond,
      ),
    ];
  }

  /** Every list whose rows name one of this resource: the orders of a customer. */
  relatedTo({ name }: AdminResource): { resource: AdminResource; target: string }[] {
    return this.resources.flatMap((resource) =>
      resource.referencesTo(name).map((column) => ({ resource, target: column.name })),
    );
  }

  private isReadUnderAnother(resource: AdminResource): boolean {
    return (
      !resource.isNamed() &&
      resource.list.all.some(
        ({ to }) =>
          to !== undefined &&
          to !== resource.name &&
          this.serves(to) &&
          resource.referencesTo(to).length > 0,
      )
    );
  }

  private readonly resolve = (name: string): Entity | undefined =>
    this.entities.get(lowerFirst(name));

  private resourcesOf(
    { name: frond, entities, facades }: CardFrond,
    settings: Record<string, ResourceSettings>,
  ): AdminResource[] {
    const own = new Map(
      entities.map(({ name, schema }) => [
        name,
        Card.fromDescriptor(schema).toSchema(this.resolve),
      ]),
    );
    const schemaOf = (
      operation: CardOp | undefined,
      side: 'input' | 'output',
    ): Entity | undefined => {
      const descriptor = operation?.[side];

      return (
        descriptor &&
        (own.get(lowerFirst(descriptor.title ?? '')) ??
          Card.fromDescriptor(descriptor).toSchema(this.resolve))
      );
    };

    return facades.flatMap(({ name, ops }) => {
      const read = (operation: string) =>
        schemaOf(
          ops.find((one) => one.name === operation),
          'output',
        );
      const [listed, one] = [read('list'), read('findById')];
      const rows = listed ?? one;
      const row = one ?? listed;
      if (
        !rows ||
        !row ||
        ![rows, row].some((entity) => new FieldSet(entity.getFields()).primary)
      )
        return [];

      return [
        new AdminResource(
          {
            frond,
            name,
            operations: ops,
            rows,
            row,
            schemaOf: (operation) => schemaOf(operation, 'input'),
            resolve: this.resolve,
          },
          settings[name],
        ),
      ];
    });
  }
}
