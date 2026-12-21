import { describe, it, expect, vi } from 'vitest';
import { runMiddlewares, type AppMiddleware } from '../src/wire/AppMiddleware.js';
import { type OperationContext } from '../src/wire/OperationContext.js';
import { ErrorCode } from '../src/wire/ErrorCode.js';
import { FougereError } from '../src/wire/FougereError.js';

function ctx(overrides?: Partial<OperationContext>): OperationContext {
  return {
    address: 'product',
    operation: 'create',
    kind: 'command',
    args: [{ name: 'Fern' }],
    state: {},
    ...overrides,
  };
}

// ── runMiddlewares ──────────────────────────────

describe('runMiddlewares', () => {
  it('runs the rest of the chain again when a middleware calls next twice', async () => {
    const ran: string[] = [];
    const twice: AppMiddleware = async (_ctx, next) => { await next(); return next(); };
    const inner: AppMiddleware = async (_ctx, next) => { ran.push('inner'); return next(); };

    await runMiddlewares([twice, inner], ctx(), async () => { ran.push('handler'); });

    expect(ran).toEqual(['inner', 'handler', 'inner', 'handler']);
  });

  it('calls handler when no middlewares', async () => {
    const handler = vi.fn(async () => 'ok');
    const result = await runMiddlewares([], ctx(), handler);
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

    await runMiddlewares([mw1, mw2], ctx(), async () => {
      order.push('handler');

      return 'done';
    });

    expect(order).toEqual(['mw1:before', 'mw2:before', 'handler', 'mw2:after', 'mw1:after']);
  });

  it('allows middleware to short-circuit', async () => {
    const handler = vi.fn(async () => 'ok');

    // The cast is the point: a middleware answers the TYPE the chain answers, and `T` is one
    // it cannot name — so inventing a value means saying out loud that it has the right shape.
    // Refusing needs no cast at all: a `throw` produces nothing.
    const blocker: AppMiddleware = async () => 'blocked' as never;

    const result = await runMiddlewares([blocker], ctx(), handler);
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
      runMiddlewares([catcher], ctx(), async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(caught).toHaveLength(1);
  });

  it('passes context to all middlewares', async () => {
    const mw: AppMiddleware = async (ctx, next) => {
      ctx.state.touched = true;

      return next();
    };

    const c = ctx();
    await runMiddlewares([mw], c, async () => c.state);

    expect(c.state.touched).toBe(true);
  });
});

// ── FougereError ────────────────────────────────

describe('FougereError', () => {
  it('has code, address, operation', () => {
    const err = new FougereError({
      code: ErrorCode.NOT_FOUND,
      message: 'Product not found',
      address: 'product',
      operation: 'findById',
    });

    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('FougereError');
    expect(err.code).toBe('NOT_FOUND');
    expect(err.address).toBe('product');
    expect(err.operation).toBe('findById');
    expect(err.message).toBe('Product not found');
  });

  it('serializes to JSON', () => {
    const err = new FougereError({
      code: ErrorCode.VALIDATION_FAILED,
      message: 'Invalid input',
      address: 'order',
      operation: 'create',
    });

    expect(err.toJSON()).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      message: 'Invalid input',
      address: 'order',
      operation: 'create',
    });
  });

  it('preserves cause', () => {
    const cause = new Error('original');
    const err = new FougereError({ code: ErrorCode.INTERNAL_ERROR, message: 'wrapped', cause });
    expect(err.cause).toBe(cause);
  });
});
