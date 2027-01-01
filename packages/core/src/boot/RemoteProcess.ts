import { FougereError } from '@fougere/error';
import { Invocation } from '../wire/Invocation.js';
import type { IdentityCard } from '../wire/card/IdentityCard.js';
import { IdentityCardReader } from '../wire/card/IdentityCardReader.js';
import type { Transport } from '../wire/Transport.js';

/** Another process of the app, under every frond `processes:` places there, and the last card it answered. */
export class RemoteProcess {
  /** How long a card is believed: a process started again with new code is read again past it. */
  static readonly CARD_LIFE_MS = 30_000;

  card: IdentityCard | undefined;

  private failure: string | undefined;

  private askedAt = 0;

  constructor(
    readonly url: string,
    readonly fronds: readonly string[],
    private readonly transportAt: (url: string) => Transport,
  ) {}

  get transport(): Transport {
    return this.transportAt(this.url);
  }

  /** Whether to ask it: it never answered, or what it answered is old. */
  isDue(): boolean {
    return !this.card || Date.now() - this.askedAt >= RemoteProcess.CARD_LIFE_MS;
  }

  /** Asks its card, the one it had staying when it does not answer. */
  async ask(address: string): Promise<void> {
    this.askedAt = Date.now();
    let answer: unknown;
    try {
      answer = await this.transport({ address, op: 'discover' }, Invocation.empty);
    } catch (error) {
      this.failure = FougereError.from(error).message;

      return;
    }
    this.failure = undefined;
    this.card = IdentityCardReader.read(answer, `Remote '${this}' (${this.url})`);
  }

  toString(): string {
    return this.fronds.join(', ');
  }

  /** Why it has no card, ex: `stock (rpc.discover: Parse error)`. */
  whyUnread(): string {
    return this.failure === undefined
      ? this.toString()
      : `${this} (rpc.discover: ${this.failure})`;
  }
}
