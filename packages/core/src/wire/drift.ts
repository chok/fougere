import { CardComparison, type CardDrift } from './card/CardComparison.js';
import { DriftReport } from './card/DriftReport.js';
import type { IdentityCard } from './card/IdentityCard.js';

/** What a consumer's synced copy no longer matches in what the producer serves. */
export function driftOf(mine: IdentityCard, theirs: IdentityCard, frond: string): CardDrift {
  return new CardComparison(mine, theirs, frond).drift();
}

/** Whether nothing at all separates the two cards. */
export function agrees({ missingDoors, missingOps, shapes, events }: CardDrift): boolean {
  return [missingDoors, missingOps, shapes, events].every((found) => found.length === 0);
}

/** The drift, in the words a deploy needs. */
export function explain(drift: CardDrift): string[] {
  return new DriftReport(drift).lines();
}
