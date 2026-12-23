import { AppClient } from '../page/AppClient.js';
import type { Fetcher } from '../page/Fetcher.js';
import { LatestRequest } from '../page/LatestRequest.js';
import { ResultPage } from '../page/ResultPage.js';
import type { FormField, FormReference } from './FormField.js';

/** One row a reference may point at, as a form offers it. */
export interface Choice {
  value: string;
  label: string;
}

/** What one load offers, and whether the target holds more than it — which is when a search is worth showing. */
export interface Offer {
  choices: Choice[];
  more: boolean;
}

/** The rows the reference fields of a form offer — a handful, and a search to reach the others. */
export class Choices {
  /** Enough to choose among at a glance; the rest is what a search is for. */
  static readonly LIMIT = 20;

  private readonly client: AppClient;
  private readonly latest = new LatestRequest();

  constructor(fetcher: Fetcher, private readonly fields: readonly FormField[]) {
    this.client = new AppClient(fetcher);
  }

  /** The first rows of the field's target, or those named with `text`; nothing once a later search of it began. */
  async search(name: string, text = ''): Promise<Offer | undefined> {
    const reference = this.fields.find((field) => field.name === name)?.reference;
    if (!reference) return undefined;

    const isLatest = this.latest.start(name);
    try {
      const offer = await this.load(reference, text);

      return isLatest() ? offer : undefined;
    } catch (failure) {
      if (isLatest()) throw failure;

      return undefined;
    }
  }

  private async load({ to, key, label }: FormReference, text: string): Promise<Offer> {
    const query = { limit: Choices.LIMIT + 1, ...(text ? { where: { [label]: { contains: text } } } : {}) };
    const { items } = new ResultPage<Record<string, unknown>>(await this.client.send({ address: to, op: 'list' }, { query }));

    return {
      choices: items.slice(0, Choices.LIMIT).map((row) => ({ value: String(row[key]), label: String(row[label] ?? row[key]) })),
      more: items.length > Choices.LIMIT,
    };
  }
}
