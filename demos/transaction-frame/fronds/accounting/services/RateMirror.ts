import { Mirror } from '@fougere/core';
import RateCard from '../entities/RateCard.js';

/** What the partner would answer. A demo says out loud what an API would hand back. */
export const upstream: { code: string; rate: number }[][] = [
  [
    { code: 'EUR', rate: 1.0 },
    { code: 'USD', rate: 1.09 },
  ],
];

/**
 * A copy that writes through the rows of `RateCard` — which is the whole reason a frame
 * can cover it. Nothing here knows a frame exists.
 */
export default class RateMirror extends Mirror<RateCard> {
  async *pull(): AsyncIterable<Partial<RateCard>[]> {
    for (const page of upstream) yield page;
  }
}
