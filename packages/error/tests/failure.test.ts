import { describe, expect, it } from 'vitest';
import { ConflictError, ErrorParser, FougereError } from '../src/index.js';

const logging = () => {
  const lines: unknown[][] = [];

  return { lines, log: { error: (...line: unknown[]) => { lines.push(line); } } };
};

describe('a failure', () => {
  it('has an id, which what wraps it keeps', () => {
    const bug = FougereError.from(new TypeError('no such column'));

    expect(bug.id).toMatch(/^[0-9a-f]{8}$/);
    expect(new FougereError('could not list', { cause: bug }).id).toBe(bug.id);
    expect(new FougereError('no such column').id).not.toBe(bug.id);
    expect(new ConflictError('taken').id).toMatch(/^[0-9a-f]{8}$/);
    expect(new ConflictError('cannot book', { cause: bug }).toJSON()).toMatchObject({ code: 'CONFLICT', id: bug.id });
  });

  it('is written whole, as what broke first', () => {
    const { lines, log } = logging();
    const thrown = new TypeError('no such column');
    const bug = FougereError.from(thrown);
    bug.writeTo(log, 'product.list');

    new FougereError('could not list', { cause: bug }).writeTo(log, 'cart.list');

    expect(lines).toEqual([[`product.list #${bug.id}`, thrown], [`cart.list #${bug.id}`, thrown]]);
  });

  it('comes from another process with its id, and no stack: the one of the parser says nothing', () => {
    const received = ErrorParser.parse({ code: 'INTERNAL_ERROR', message: 'Internal error', id: '3fa9c1d2' });

    expect(received.toJSON()).toMatchObject({ id: '3fa9c1d2' });
    expect(received.stack).toBe('FougereError: Internal error');
  });
});
