import { BodyReader, type Body } from './BodyReader.js';

let limit = 2 * 1024 * 1024;

/** The room a hop keeps for what it adds around a call — trace, identity, state — which never counts against the caller. */
export const ENVELOPE_BYTES = 64 * 1024;

export function maxBodyBytes(): number {
  return limit;
}

/** Set by `applyConfig` from `maxBodyBytes:`. */
export function setMaxBodyBytes(bytes: number): void {
  if (!Number.isInteger(bytes) || bytes <= 0) {
    throw new Error(`maxBodyBytes must be a positive whole number of bytes, got ${String(bytes)}.`);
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

/** A body as text, refused past `max`: on its declared length first, then while counting. */
export function readWithin(body: Body, max: number, declared?: string | null): Promise<string> {
  return new BodyReader(max).text(body, declared);
}

/** A request's body as text, refused past `max`, streamed wherever the runtime hands `Request.body` over. */
export function bodyTextOf(request: Request, max: number): Promise<string> {
  return new BodyReader(max).textOf(request);
}

/** The JSON body of a request, within `maxBodyBytes`; no body reads as `undefined`, another type is refused. */
export function jsonBodyOf(request: Request): Promise<unknown> {
  return new BodyReader(limit).jsonOf(request);
}
