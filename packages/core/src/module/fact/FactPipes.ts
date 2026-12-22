import { Key } from '../../wire/Key.js';
import { lowerFirst } from '@fougere/schema';
import type { Frond } from '../../descriptor/Frond.js';
import type { Fronds } from '../../descriptor/Fronds.js';
import type { Diagnostic } from '../../diagnostic.js';
import { addressOf } from '../../wire/Facade.js';
import type { Listener } from './Listener.js';

/** The operations that finish each fact before anyone is handed it, in the order the frond owning the fact gives them. */
export class FactPipes {
  private readonly byFact = new Map<string, readonly Listener[]>();

  /** The handlers `pipes:` lists, by fact. */
  private readonly orders: ReadonlyMap<string, readonly string[]>;

  constructor(fronds: Fronds, private readonly fileOf: (facade: string) => string, private readonly refused: Diagnostic[]) {
    this.orders = new Map(fronds.flatMap((frond) => Object.entries(frond.pipes ?? {}).map(([fact, order]) => {
      if (!frond.entity(lowerFirst(fact))) this.refuseNotOwned(frond, fact);

      return [lowerFirst(fact), order] as const;
    })));
  }

  add(fact: string, pipe: Listener): void {
    const known = this.of(fact);
    if (!known.some((one) => one.isSame(pipe))) this.byFact.set(fact, [...known, pipe]);
  }

  of(fact: string): readonly Listener[] {
    return this.byFact.get(fact) ?? [];
  }

  /** Puts each fact's in order, once every frond has added its own. */
  order(): void {
    for (const [fact, pipes] of this.byFact) this.byFact.set(fact, this.ordered(fact, pipes));
  }

  private ordered(fact: string, pipes: readonly Listener[]): readonly Listener[] {
    const order = this.orders.get(fact);
    if (!order) {
      if (pipes.length > 1) this.refuseUnordered(fact, pipes);

      return pipes;
    }

    const facades = order.map((handler) => Key.facade(addressOf(handler)));
    const unlisted = pipes.filter((pipe) => !facades.includes(pipe.facade));
    if (unlisted.length > 0) this.refuseUnlisted(fact, unlisted, order);

    return pipes.toSorted((one, other) => facades.indexOf(one.facade) - facades.indexOf(other.facade));
  }

  private refuseNotOwned({ name, source }: Frond, fact: string): void {
    this.refused.push({
      severity: 'blocking',
      code: 'pipes-not-owned',
      filePath: source.path,
      frond: name,
      subject: fact,
      message: `The frond '${name}' gives an order for ${fact}, but ${fact} is declared in another frond. `
        + 'Move pipes: to the frond.config.ts of that frond.',
    });
  }

  private refuseUnordered(fact: string, pipes: readonly Listener[]): void {
    this.refused.push({
      severity: 'blocking',
      code: 'pipes-unordered',
      filePath: this.fileOf(pipes[0]!.facade),
      subject: fact,
      message: `${pipes.join(' and ')} ${pipes.length === 2 ? 'both' : 'all'} change ${fact}, in no set order. Give the order in `
        + `frond.config.ts of the frond that owns ${fact}: pipes: { ${fact}: [${pipes.map((pipe) => `'${new Key(pipe.facade).handler()}'`).join(', ')}] }. `
        + 'Or, if only one of them changes it, make the others take Fact<…> instead.',
    });
  }

  private refuseUnlisted(fact: string, unlisted: readonly Listener[], order: readonly string[]): void {
    const isOne = unlisted.length === 1;

    this.refused.push({
      severity: 'blocking',
      code: 'pipes-unlisted',
      filePath: this.fileOf(unlisted[0]!.facade),
      subject: fact,
      message: `${unlisted.join(', ')} ${isOne ? 'changes' : 'change'} ${fact}, `
        + `but pipes: for ${fact} lists only ${order.join(', ')}. Add ${isOne ? 'it' : 'them'} to pipes:, `
        + 'or make it take Fact<…> if it only reads.',
    });
  }
}
