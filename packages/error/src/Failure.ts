import { FougereError } from './FougereError.js';

/**
 * What went wrong once, wherever it is read: every process it goes through names it by one id, and one of them writes it whole.
 * Ex: `#3fa9c1d2` in the log of `catalog`, in the log of `shop` that called it, and in what the page received.
 *
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors#find-an-error-in-the-logs).
 */
export class Failure {
  private static readonly known = new WeakMap<object, Failure>();

  /** Whether this process wrote a line of it. */
  isWritten = false;

  private constructor(readonly id: string, private readonly message: string, private isWhole: boolean) {}

  /** The one failure of a thrown value: its own, or that of what it was thrown for. */
  static of(thrown: unknown): Failure {
    if (typeof thrown !== 'object' || thrown === null) return new Failure(Failure.newId(), String(thrown), false);
    const known = Failure.known.get(thrown);
    if (known) return known;

    const failure = Failure.received(thrown) ?? Failure.under(thrown) ?? new Failure(Failure.newId(), Failure.messageOf(thrown), false);
    Failure.known.set(thrown, failure);

    return failure;
  }

  /** Lets go of a value once its request is answered: thrown again, it is another failure. */
  static forget(thrown: unknown): void {
    for (let one = thrown; typeof one === 'object' && one !== null; one = (one as { cause?: unknown }).cause) Failure.known.delete(one);
  }

  /** Writes it under `line`: whole the first time, by its id and its message after, and where another process already did. */
  write(line: string, thrown: unknown, print: (text: string, ...args: unknown[]) => void): void {
    const named = `${line} #${this.id}`;
    if (this.isWhole) print(`${named} ${this.message}`);
    else print(named, Failure.unwrapped(thrown));
    this.isWritten = true;
    this.isWhole = true;
  }

  /** One another process answered with its id wrote it whole there. */
  private static received(thrown: object): Failure | undefined {
    return thrown instanceof FougereError && thrown.id !== undefined ? new Failure(thrown.id, thrown.message, true) : undefined;
  }

  private static under({ cause }: { cause?: unknown }): Failure | undefined {
    return typeof cause === 'object' && cause !== null ? Failure.of(cause) : undefined;
  }

  /** The error itself, when what was thrown only repeats its message. */
  private static unwrapped(thrown: unknown): unknown {
    const { message, cause } = (thrown ?? {}) as { message?: unknown; cause?: { message?: unknown } };

    return cause && cause.message === message ? cause : thrown;
  }

  private static messageOf(thrown: object): string {
    return String((thrown as { message?: unknown }).message ?? thrown);
  }

  private static newId(): string {
    return [...globalThis.crypto.getRandomValues(new Uint8Array(4))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }
}
