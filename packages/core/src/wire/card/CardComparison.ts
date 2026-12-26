import { Card, type Change, type SchemaDescriptor } from '@fougere/schema';
import type { IdentityCard } from './IdentityCard.js';

type CardFrond = IdentityCard['fronds'][number];

/** What separates the copy a consumer holds of a frond from what its producer serves. */
export interface CardDrift {
  frond: string;
  /** A facade the consumer calls that the producer no longer serves. */
  missingDoors: string[];
  /** An operation the consumer calls that the facade no longer has. */
  missingOps: { facade: string; ops: string[] }[];
  /** What an operation the consumer still calls answers, and how it moved. */
  shapes: { facade: string; op: string; changes: Change[] }[];
  /** An event the consumer subscribes to whose shape moved, or that is gone. */
  events: { event: string; changes: Change[] | 'gone' }[];
}

/** One frond on two cards: the one a consumer synced, and the one its producer answers now. */
export class CardComparison {
  private readonly mine: readonly CardFrond[];

  private readonly theirs: readonly CardFrond[];

  constructor(mine: IdentityCard, theirs: IdentityCard, private readonly frond: string) {
    this.mine = mine.fronds.filter(({ name }) => name === frond);
    this.theirs = theirs.fronds.filter(({ name }) => name === frond);
  }

  drift(): CardDrift {
    const facades = this.mine.flatMap((frond) => frond.facades);
    const served = new Map(this.theirs.flatMap((frond) => frond.facades).map(({ name, ops }) => [name, ops] as const));
    const still = facades.filter(({ name }) => served.has(name)).map((mine) => ({ ...mine, theirs: served.get(mine.name)! }));

    return {
      frond: this.frond,
      missingDoors: facades.filter(({ name }) => !served.has(name)).map(({ name }) => name),
      missingOps: still.flatMap(({ name: facade, ops, theirs }) => {
        const missing = ops.map((op) => op.name).filter((name) => !theirs.some((op) => op.name === name));

        return missing.length > 0 ? [{ facade, ops: missing.sort() }] : [];
      }),
      shapes: still.flatMap(({ name: facade, ops, theirs }) => ops.flatMap(({ name: op, output }) => {
        const changes = this.changes(output, theirs.find((one) => one.name === op)?.output);

        return changes.length > 0 ? [{ facade, op, changes }] : [];
      })),
      events: this.driftInEvents(),
    };
  }

  private driftInEvents(): CardDrift['events'] {
    const announced = new Map(this.theirs.flatMap((frond) => frond.events ?? []).map((event) => [event.name, event.schema] as const));

    return this.mine.flatMap((frond) => frond.events ?? []).flatMap(({ name: event, schema }): CardDrift['events'] => {
      if (!announced.has(event)) return [{ event, changes: 'gone' }];
      const changes = this.changes(schema, announced.get(event));

      return changes.length > 0 ? [{ event, changes }] : [];
    });
  }

  private changes(mine: SchemaDescriptor | undefined, theirs: SchemaDescriptor | undefined): Change[] {
    return mine && theirs ? Card.fromDescriptor(mine).diff(Card.fromDescriptor(theirs)).changes : [];
  }
}
