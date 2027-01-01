/**
 * The two halves of what a call can refuse, and the line between them.
 *
 * What the FRAMEWORK refuses is implied by facts already on the card, so it does not travel —
 * writing it beside every op would be one fact in two places. What the FROND refuses does, since
 * nothing else implies that `publish` answers `CONFLICT`.
 */
import { describe, it, expect } from 'vitest';
import {
  ConflictError,
  OperationRefusals,
  ServiceUnavailableError,
  type Refusable,
} from '../src/index.js';

const codesOf = (operation: Refusable) =>
  new OperationRefusals(operation).all.map(({ code }) => code);

describe('what the framework implies', () => {
  /** `InFlight.enter` refuses a call that arrives after the facade closed. Any op can meet it. */
  it('names the drained facade on every operation', () => {
    expect(codesOf({ kind: 'query' })).toContain('SERVICE_UNAVAILABLE');
  });

  /** `InputView` returns the invocation untouched when the op declares no view. */
  it('judges at the facade only where a view is declared', () => {
    expect(codesOf({ kind: 'query', input: {} })).toContain('VALIDATION_FAILED');
    expect(codesOf({ kind: 'query' })).not.toContain('VALIDATION_FAILED');
  });

  /** `StorageGuard` judges what a handler WRITES, so a reading op never meets it. */
  it('guards a write and not a read', () => {
    expect(codesOf({ kind: 'command' })).toContain('BAD_REQUEST');
    expect(codesOf({ kind: 'query' })).not.toContain('BAD_REQUEST');
  });

  /** Only a call that leaves can fail to arrive. */
  it('names the wire only where the op crosses one', () => {
    expect(codesOf({ kind: 'query', remote: true })).toContain('GATEWAY_TIMEOUT');
    expect(codesOf({ kind: 'query', remote: false })).not.toContain('GATEWAY_TIMEOUT');
  });

  /**
   * `toPublicError` replaces its message before it leaves, so a caller never learns anything it
   * could act on. That makes it a bug rather than a refusal, and a contract must not name it.
   */
  it('never names the one whose message does not travel', () => {
    expect(codesOf({ kind: 'command', input: {}, remote: true })).not.toContain(
      'INTERNAL_ERROR',
    );
  });
});

describe('what the frond declares', () => {
  it('puts the two halves together, sorted and without a repeat', () => {
    const all = codesOf({
      kind: 'command',
      input: {},
      errors: [ConflictError, ServiceUnavailableError],
    });

    expect(all).toEqual([...all].sort());
    expect(all.filter((code) => code === 'SERVICE_UNAVAILABLE')).toHaveLength(1);
    expect(all).toContain('CONFLICT');
  });

  /** An op that refuses nothing of its own still meets the facade — the list is never empty. */
  it('answers with the framework half alone when the frond declares none', () => {
    expect(codesOf({ kind: 'query' })).toEqual(['SERVICE_UNAVAILABLE']);
  });
});
