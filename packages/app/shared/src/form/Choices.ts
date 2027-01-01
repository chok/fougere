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
  private readonly rows = new Map<string, Promise<Choice>>();

  constructor(
    fetcher: Fetcher,
    private readonly fields: readonly FormField[],
  ) {
    this.client = new AppClient(fetcher);
  }

  /** The first rows of the field's target, or those named with `text`, and always the one chosen; nothing once a later search of it began. */
  async search(name: string, text = '', chosen?: unknown): Promise<Offer | undefined> {
    const reference = this.fields.find((field) => field.name === name)?.reference;
    if (!reference) return undefined;

    const isLatest = this.latest.start(name);
    try {
      const offer = await this.withChosen(
        await this.load(reference, text),
        reference,
        chosen,
      );

      return isLatest() ? offer : undefined;
    } catch (failure) {
      if (isLatest()) throw failure;

      return undefined;
    }
  }

  private async withChosen(
    offer: Offer,
    reference: FormReference,
    chosen: unknown,
  ): Promise<Offer> {
    const value = String(chosen ?? '');
    if (value === '' || offer.choices.some((choice) => choice.value === value))
      return offer;

    return { ...offer, choices: [await this.rowOf(reference, value), ...offer.choices] };
  }

  /** The row a field holds already, asked for once. */
  private rowOf(reference: FormReference, value: string): Promise<Choice> {
    const name = `${reference.to}:${value}`;
    const row = this.rows.get(name) ?? this.askedRow(reference, value);
    this.rows.set(name, row);

    return row;
  }

  /** Named by its key when the app does not show it. */
  private async askedRow(reference: FormReference, value: string): Promise<Choice> {
    const named = { value, label: value };

    try {
      const answer = await this.client.send(
        { address: reference.to, op: 'list' },
        { query: { limit: 1, where: { [reference.key]: value } } },
      );
      const choices = new ResultPage<Record<string, unknown>>(answer).items.map((row) =>
        Choices.choiceOf(reference, row),
      );

      return choices.find((choice) => choice.value === value) ?? named;
    } catch {
      return named;
    }
  }

  private static choiceOf(
    { key, label }: FormReference,
    row: Record<string, unknown>,
  ): Choice {
    return { value: String(row[key]), label: String(row[label] ?? row[key]) };
  }

  private async load(reference: FormReference, text: string): Promise<Offer> {
    const { to, label } = reference;
    const query = {
      limit: Choices.LIMIT + 1,
      ...(text ? { where: { [label]: { contains: text } } } : {}),
    };
    const { items } = new ResultPage<Record<string, unknown>>(
      await this.client.send({ address: to, op: 'list' }, { query }),
    );

    return {
      choices: items
        .slice(0, Choices.LIMIT)
        .map((row) => Choices.choiceOf(reference, row)),
      more: items.length > Choices.LIMIT,
    };
  }
}
