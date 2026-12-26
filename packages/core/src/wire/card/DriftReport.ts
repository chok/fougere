import type { Change } from '@fougere/schema';
import type { CardDrift } from './CardComparison.js';

/** A drift between two cards, in the words a deploy needs. */
export class DriftReport {
  constructor(private readonly drift: CardDrift) {}

  lines(): string[] {
    const { frond, missingDoors, missingOps, shapes, events } = this.drift;

    return [
      ...missingDoors.map((facade) => `${frond}.${facade} — you call it, it is not served`),
      ...missingOps.map(({ facade, ops }) => `${frond}.${facade} — gone: ${ops.join(', ')}`),
      ...shapes.flatMap(({ facade, op, changes }) => changes.map((change) => `${frond}.${facade}.${op} — ${this.describe(change)}`)),
      ...events.flatMap(({ event, changes }) => (changes === 'gone'
        ? [`${event} — you subscribe to it, it is no longer announced`]
        : changes.map((change) => `${event} — ${this.describe(change)} → ${this.orderFor(change)}`))),
    ];
  }

  /** A reader leaves out a field it does not know, and refuses any other change. */
  private orderFor(change: Change): string {
    return change.kind === 'added'
      ? 'the readers leave it out until they re-sync'
      : 're-sync and deploy the readers, THEN the sender';
  }

  private describe(change: Change): string {
    switch (change.kind) {
      case 'added': return `+ ${change.field}${change.required ? ' (required)' : ''}`;
      case 'removed': return `- ${change.field}`;
      case 'renamed': return `${change.from} → ${change.to}`;
      case 'retyped': return `${change.field}: ${[...change.from].join('|')} → ${[...change.to].join('|')}`;
      case 'reshaped': return `${change.field}: its bounds moved`;
      case 'required': return `${change.field}: ${change.from ? 'no longer' : 'now'} required`;
      case 'restated': return `${change.field}: its ${change.axis} moved`;
    }
  }
}
