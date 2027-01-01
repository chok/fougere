import type { IdentityCard } from '@fougere/core';

/** The operations a test reaches outside the fronds it mounts: the only ones it can break, or answer for. */
export class OutsideOperations {
  constructor(
    private readonly card: IdentityCard,
    private readonly outside: readonly string[],
  ) {}

  /** Refuses a key of `option` that no call would ever meet, since the test would pass having proved nothing. */
  refuseUnreached(option: 'faults' | 'stub', keys: readonly string[]): void {
    for (const key of keys) {
      if (this.names(({ name }) => this.outside.includes(name)).includes(key)) continue;
      if (this.names(() => true).includes(key)) {
        throw new Error(
          `[${option}] '${key}' is answered by its own code in this test, so no call to it ${option === 'faults' ? 'can break' : 'takes that answer'}. ` +
            `Mount the frond that calls it alone: testApp({ fronds: ['…'] })${option === 'faults' ? ', or the app as processes: splits it: testApp({ split: true })' : ''}.`,
        );
      }

      throw new Error(`[${option}] No frond serves '${key}'.${this.near(key)}`);
    }
  }

  private names(isRead: (frond: IdentityCard['fronds'][number]) => boolean): string[] {
    return this.card.fronds
      .filter(isRead)
      .flatMap(({ facades }) =>
        facades.flatMap(({ name, ops }) => ops.map((op) => `${name}.${op.name}`)),
      );
  }

  private near(key: string): string {
    const [address] = key.split('.');
    const same = this.names(() => true).filter((name) => name.startsWith(`${address}.`));

    return same.length === 0 ? '' : ` It serves ${same.join(', ')}.`;
  }
}
