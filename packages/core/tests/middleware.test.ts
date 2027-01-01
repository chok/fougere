import { describe, it, expect, vi } from 'vitest';
import { OperationCall } from '../src/dispatch/OperationCall.js';
import type { AppMiddleware } from '../src/wire/AppMiddleware.js';
import { StateShape } from '../src/wire/StateShape.js';
import { FougereError, NotFoundError, ValidationFailedError } from '@fougere/error';

const reached = { address: 'product', operation: 'create', kind: 'command' } as const;

const run = (
  middlewares: readonly AppMiddleware[],
  handler: () => Promise<unknown>,
): Promise<unknown> =>
  OperationCall.receive(reached, {}, StateShape.empty).run(middlewares, handler);

describe('the middlewares of a call', () => {
  it('runs the rest of the chain again when a middleware calls next twice', async () => {
    const ran: string[] = [];
    const twice: AppMiddleware = async (_ctx, next) => {
      await next();

      return next();
    };
    const inner: AppMiddleware = async (_ctx, next) => {
      ran.push('inner');

      return next();
    };

    await run([twice, inner], async () => {
      ran.push('handler');
    });

    expect(ran).toEqual(['inner', 'handler', 'inner', 'handler']);
  });

  it('calls handler when no middlewares', async () => {
    const handler = vi.fn(async () => 'ok');
    const result = await run([], handler);
    expect(result).toBe('ok');
    expect(handler).toHaveBeenCalledOnce();
  });

  it('executes middlewares in onion order', async () => {
    const order: string[] = [];

    const mw1: AppMiddleware = async (_ctx, next) => {
      order.push('mw1:before');
      const result = await next();
      order.push('mw1:after');

      return result;
    };

    const mw2: AppMiddleware = async (_ctx, next) => {
      order.push('mw2:before');
      const result = await next();
      order.push('mw2:after');

      return result;
    };

    await run([mw1, mw2], async () => {
      order.push('handler');

      return 'done';
    });

    expect(order).toEqual([
      'mw1:before',
      'mw2:before',
      'handler',
      'mw2:after',
      'mw1:after',
    ]);
  });

  it('allows middleware to short-circuit', async () => {
    const handler = vi.fn(async () => 'ok');

    // The cast is the point: a middleware answers the TYPE the chain answers, and `T` is one
    // it cannot name — so inventing a value means saying out loud that it has the right shape.
    // Refusing needs no cast at all: a `throw` produces nothing.
    const blocker: AppMiddleware = async () => 'blocked' as never;

    const result = await run([blocker], handler);
    expect(result).toBe('blocked');
    expect(handler).not.toHaveBeenCalled();
  });

  it('propagates errors from handler through middlewares', async () => {
    const caught: unknown[] = [];

    const catcher: AppMiddleware = async (_ctx, next) => {
      try {
        return await next();
      } catch (err) {
        caught.push(err);
        throw err;
      }
    };

    await expect(
      run([catcher], async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(caught).toHaveLength(1);
  });

  it('hands every middleware the same context', async () => {
    const seen: unknown[] = [];
    const keep: AppMiddleware = async (context, next) => {
      seen.push(context);

      return next();
    };

    await run([keep, keep], async () => 'ok');

    expect(seen[0]).toBe(seen[1]);
    expect(seen[0]).toMatchObject(reached);
  });
});

// ── FougereError ────────────────────────────────

describe('FougereError', () => {
  it('has code, address, operation', () => {
    const err = new NotFoundError('Product not found', {
      address: 'product',
      operation: 'findById',
    });

    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('NotFoundError');
    expect(err.code).toBe('NOT_FOUND');
    expect(err.address).toBe('product');
    expect(err.operation).toBe('findById');
    expect(err.message).toBe('Product not found');
  });

  it('serializes to JSON', () => {
    const err = new ValidationFailedError('Invalid input', {
      address: 'order',
      operation: 'create',
    });

    expect(err.toJSON()).toEqual({
      code: 'VALIDATION_FAILED',
      message: 'Invalid input',
      address: 'order',
      operation: 'create',
      trackingId: err.trackingId,
    });
  });

  it('preserves cause', () => {
    const cause = new Error('original');
    const err = new FougereError('wrapped', { cause });
    expect(err.cause).toBe(cause);
  });
});
