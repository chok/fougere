import { BootError } from '../BootError.js';

/** How much a caller may send in one call, one limit for the whole process. */
export class BodyLimit {
  /** The room a hop keeps for what it adds around a call — trace, identity, state — which never counts against the caller. */
  static readonly ENVELOPE = 64 * 1024;

  private static current = 2 * 1024 * 1024;

  static get bytes(): number {
    return BodyLimit.current;
  }

  /** Set by `applyConfig` from `maxBodyBytes:`. */
  static set bytes(bytes: number) {
    if (!Number.isInteger(bytes) || bytes <= 0) {
      throw new BootError({
        code: 'config-invalid',
        subject: 'maxBodyBytes',
        message: `maxBodyBytes must be a positive whole number of bytes, got ${String(bytes)}.`,
      });
    }
    BodyLimit.current = bytes;
  }

  /**
   * What a forwarding process may frame: the caller's limit, plus the envelope's room.
   *
   * Documented: [gradient](https://fougere.dev/docs/concepts/configuration).
   */
  static get frameBytes(): number {
    return BodyLimit.current + BodyLimit.ENVELOPE;
  }
}
