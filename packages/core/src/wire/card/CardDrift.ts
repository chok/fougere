import { Card, type Change, type SchemaDescriptor } from '@fougere/schema';
import type { IdentityCard } from './IdentityCard.js';

type CardFrond = IdentityCard['fronds'][number];

/**
 * What separates the copy a consumer holds of a frond from what its producer serves now.
 * Ex: `new CardDrift(mine, theirs, 'blog').lines`.
 */
export class CardDrift {
  /** A facade the consumer calls that the producer no longer serves. */
  readonly missingDoors: readonly string[];

  /** An operation the consumer calls that the facade no longer has. */
  readonly missingOps: readonly { facade: string; ops: string[] }[];

  /** What an operation the consumer still calls answers, and how it moved. */
  readonly shapes: readonly { facade: string; op: string; changes: Change[] }[];

  /** An event the consumer subscribes to whose shape moved, or that is gone. */
  readonly events: readonly { event: string; changes: Change[] | 'gone' }[];

  private readonly mine: readonly CardFrond[];

  private readonly theirs: readonly CardFrond[];

  constructor(
    mine: IdentityCard,
    theirs: IdentityCard,
    readonly frond: string,
  ) {
    this.mine = mine.fronds.filter(({ name }) => name === frond);
    this.theirs = theirs.fronds.filter(({ name }) => name === frond);

    const facades = this.mine.flatMap((one) => one.facades);
    const served = new Map(
      this.theirs
        .flatMap((one) => one.facades)
        .map(({ name, ops }) => [name, ops] as const),
    );
    const onBoth = facades.flatMap(({ name, ops }) =>
      served.has(name) ? [{ facade: name, ops, servedOps: served.get(name)! }] : [],
    );

    this.missingDoors = facades
      .filter(({ name }) => !served.has(name))
      .map(({ name }) => name);
    this.missingOps = onBoth
      .map(({ facade, ops, servedOps }) => ({
        facade,
        ops: ops
          .map(({ name }) => name)
          .filter((name) => !servedOps.some((op) => op.name === name))
          .sort(),
      }))
      .filter(({ ops }) => ops.length > 0);
    this.shapes = onBoth
      .flatMap(({ facade, ops, servedOps }) =>
        ops.map(({ name: op, output }) => ({
          facade,
          op,
          changes: CardDrift.changes(
            output,
            servedOps.find(({ name }) => name === op)?.output,
          ),
        })),
      )
      .filter(({ changes }) => changes.length > 0);
    this.events = this.eventsThatMoved();
  }

  isEmpty(): boolean {
    return [this.missingDoors, this.missingOps, this.shapes, this.events].every(
      ({ length }) => length === 0,
    );
  }

  /** In the words a deploy needs. */
  get lines(): string[] {
    const { frond, missingDoors, missingOps, shapes, events } = this;

    return [
      ...missingDoors.map(
        (facade) => `${frond}.${facade} — you call it, it is not served`,
      ),
      ...missingOps.map(
        ({ facade, ops }) => `${frond}.${facade} — gone: ${ops.join(', ')}`,
      ),
      ...shapes.flatMap(({ facade, op, changes }) =>
        changes.map((change) => `${frond}.${facade}.${op} — ${this.describe(change)}`),
      ),
      ...events.flatMap(({ event, changes }) =>
        changes === 'gone'
          ? [`${event} — you subscribe to it, it is no longer announced`]
          : changes.map(
              (change) =>
                `${event} — ${this.describe(change)} → ${this.orderFor(change)}`,
            ),
      ),
    ];
  }

  private eventsThatMoved(): CardDrift['events'] {
    const announced = new Map(
      this.theirs
        .flatMap((one) => one.events ?? [])
        .map(({ name, schema }) => [name, schema] as const),
    );

    return this.mine
      .flatMap((one) => one.events ?? [])
      .flatMap(({ name: event, schema }): CardDrift['events'] => {
        if (!announced.has(event)) return [{ event, changes: 'gone' }];
        const changes = CardDrift.changes(schema, announced.get(event));

        return changes.length > 0 ? [{ event, changes }] : [];
      });
  }

  /** A reader leaves out a field it does not know, and refuses any other change. */
  private orderFor(change: Change): string {
    return change.kind === 'added'
      ? 'the readers leave it out until they re-sync'
      : 're-sync and deploy the readers, THEN the sender';
  }

  private describe(change: Change): string {
    switch (change.kind) {
      case 'added':
        return `+ ${change.field}${change.required ? ' (required)' : ''}`;
      case 'removed':
        return `- ${change.field}`;
      case 'renamed':
        return `${change.from} → ${change.to}`;
      case 'retyped':
        return `${change.field}: ${[...change.from].join('|')} → ${[...change.to].join('|')}`;
      case 'reshaped':
        return `${change.field}: its bounds moved`;
      case 'required':
        return `${change.field}: ${change.from ? 'no longer' : 'now'} required`;
      case 'restated':
        return `${change.field}: its ${change.axis} moved`;
    }
  }

  private static changes(
    mine: SchemaDescriptor | undefined,
    theirs: SchemaDescriptor | undefined,
  ): Change[] {
    return mine && theirs
      ? Card.fromDescriptor(mine).diff(Card.fromDescriptor(theirs)).changes
      : [];
  }
}
