import { BootError } from '../BootError.js';

let limit = 2 * 1024 * 1024;

/** The room a hop keeps for what it adds around a call — trace, identity, state — which never counts against the caller. */
export const ENVELOPE_BYTES = 64 * 1024;

export function maxBodyBytes(): number {
  return limit;
}

/** Set by `applyConfig` from `maxBodyBytes:`. */
export function setMaxBodyBytes(bytes: number): void {
  if (!Number.isInteger(bytes) || bytes <= 0) {
    throw new BootError({ code: 'config-invalid', subject: 'maxBodyBytes', message: `maxBodyBytes must be a positive whole number of bytes, got ${String(bytes)}.` });
  }
  limit = bytes;
}

/**
 * What a forwarding process may frame: the caller's limit, plus the envelope's room.
 *
 * Documented: [gradient](https://fougere.dev/docs/concepts/configuration).
 */
export function maxFrameBytes(): number {
  return limit + ENVELOPE_BYTES;
}
