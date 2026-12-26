import type { Event } from '@fougere/core';
import type CanBook from '../../booking/entities/CanBook.js';
import type Verdict from '../../booking/entities/Verdict.js';

/** One subscriber with an opinion. Its return type IS its answer — nothing registers it. */
export default class CalendarHandler {
  async check(question: Event<CanBook>): Promise<Verdict> {
    void question;

    return { from: 'calendar', ok: true } as Verdict;
  }
}
