import { FougereError } from '@fougere/error';
import type { Diagnostic } from './diagnostic.js';
import type { Reason } from './Reason.js';

/**
 * A boot stopped by what it was handed rather than by a bug: every reason found so far, each naming where to look.
 * Ex: `error.reasons[0].code` is `port-implemented-twice`.
 *
 * Documented: [errors](https://fougere.dev/docs/behaviour/errors#when-the-app-does-not-start).
 */
export class BootError extends FougereError {
  static override readonly code = 'BOOT_REFUSED';

  readonly reasons: readonly Reason[];

  constructor(refused: Reason | readonly Reason[]) {
    const reasons = Array.isArray(refused)
      ? (refused as readonly Reason[])
      : [refused as Reason];
    super(BootError.messageOf(reasons), {
      cause: reasons.find((reason) => reason.cause !== undefined)?.cause,
    });
    this.reasons = reasons;
    this.stack = `${this.name}: ${this.message}`;
    this.printOnce();
  }

  /** Stops the boot on what is blocking among them, all at once — and does nothing when nothing is. */
  static refuse(diagnostics: readonly Diagnostic[]): void {
    const blocking = diagnostics.filter((one) => one.severity === 'blocking');
    if (blocking.length > 0) throw new BootError(blocking);
  }

  /** Node lists what is enumerable under an error nothing caught, which would say every reason a second time. */
  private printOnce(): void {
    for (const key of Object.keys(this))
      Object.defineProperty(this, key, { enumerable: false });
  }

  private static messageOf(reasons: readonly Reason[]): string {
    const count = `${reasons.length} reason${reasons.length === 1 ? '' : 's'}`;

    return [
      `Fougere cannot start: ${count}.`,
      ...reasons.map((reason) => BootError.lineOf(reason)),
    ].join('\n\n');
  }

  private static lineOf({ code, subject, message, filePath }: Reason): string {
    const indented = [message, filePath]
      .filter((text) => text !== undefined)
      .join('\n')
      .replaceAll('\n', '\n    ');

    return `  [${code}]${subject ? ` ${subject}` : ''}\n    ${indented}`;
  }
}
