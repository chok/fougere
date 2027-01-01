import { BadRequestError } from '@fougere/error';
import { LIST_OPTION_KEYS, LIST_OPTION_SHAPES, type ListOptions } from './ListOptions.js';

/** Refuses, as `BAD_REQUEST`, an option a list does not take, a bad count, or an order by an unknown field. */
export class ListOptionsCheck {
  private static readonly COUNTS = LIST_OPTION_KEYS.filter(
    (key) => LIST_OPTION_SHAPES[key]?.type === 'integer',
  );

  constructor(
    private readonly entity: string,
    private readonly fields: readonly string[],
  ) {}

  judge(options: object | undefined): void {
    if (!options) return;

    this.judgeNames(Object.keys(options));
    this.judgeCounts(options as Record<string, unknown>);
    this.judgeOrder(options);
  }

  private judgeNames(names: readonly string[]): void {
    const strangers = names.filter((key) => !LIST_OPTION_KEYS.includes(key));
    if (strangers.length === 0) return;

    this.refuse(
      `unknown option ${strangers.map((name) => `\`${name}\``).join(', ')}. ` +
        `Known options are ${LIST_OPTION_KEYS.join(', ')} — to filter, pass \`where: { ${strangers[0]}: … }\`.`,
    );
  }

  private judgeCounts(options: Record<string, unknown>): void {
    for (const count of ListOptionsCheck.COUNTS) {
      const value = options[count];
      if (
        value === undefined ||
        (typeof value === 'number' && Number.isInteger(value) && value >= 0)
      )
        continue;

      this.refuse(
        `\`${count}\` is ${typeof value === 'number' ? value : JSON.stringify(value)}; it takes a whole number, 0 or more.`,
      );
    }
  }

  private judgeOrder({ orderBy, after, order }: ListOptions): void {
    if (order !== undefined && order !== 'asc' && order !== 'desc')
      this.refuse(`\`order\` is ${JSON.stringify(order)}, not 'asc' or 'desc'.`);
    if (after !== undefined && orderBy !== undefined) {
      this.refuse(
        '`after` pages by the key, so it does not follow `orderBy`. Page with `page` or `offset` instead.',
      );
    }
    if (orderBy === undefined || this.fields.includes(orderBy)) return;

    this.refuse(
      `unknown orderBy \`${orderBy}\`. ${this.entity} declares ${this.fields.join(', ')}.`,
    );
  }

  private refuse(message: string): never {
    throw new BadRequestError(`${this.entity}.list(): ${message}`);
  }
}
