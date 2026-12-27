import { describe, expect, it } from 'vitest';
import { ErrorParser, Failure, FougereError } from '../src/index.js';

const lines = () => {
  const printed: unknown[][] = [];

  return { printed, print: (...line: unknown[]) => { printed.push(line); } };
};

describe('Failure', () => {
  it('is one for a thrown value, however many ask, and one for what wraps it', () => {
    const bug = new TypeError('no such column');

    expect(Failure.of(bug).id).toMatch(/^[0-9a-f]{8}$/);
    expect(Failure.of(new FougereError('could not list', { cause: bug })).id).toBe(Failure.of(bug).id);
    expect(Failure.of(new TypeError('no such column')).id).not.toBe(Failure.of(bug).id);
  });

  it('is written whole once, then by its id and its message', () => {
    const { printed, print } = lines();
    const bug = new TypeError('no such column');
    const { id } = Failure.of(bug);
    Failure.of(bug).write('product.list', bug, print);
    Failure.of(bug).write('cart.checkout', bug, print);

    expect(printed).toEqual([[`product.list #${id}`, bug], [`cart.checkout #${id} no such column`]]);
  });

  it('keeps the id another process gave it, which wrote it whole', () => {
    const { printed, print } = lines();
    const received = ErrorParser.parse({ code: 'INTERNAL_ERROR', message: 'Internal error', id: '3fa9c1d2' });
    Failure.of(received).write('cart.checkout', received, print);

    expect(printed).toEqual([['cart.checkout #3fa9c1d2 Internal error']]);
    expect(received.toJSON()).toMatchObject({ id: '3fa9c1d2' });
  });

  it('is another one when the same value is thrown for another request', () => {
    const shared = new Error('always this one');
    const first = Failure.of(shared).id;
    Failure.forget(shared);

    expect(Failure.of(shared).id).not.toBe(first);
  });

  it('calls a thrown value by its code, or by its class when it has none', () => {
    expect([new FougereError('x'), new TypeError('x'), Object.assign(new Error('x'), { code: 'ENOENT' }), 'boom'].map((one) => Failure.codeOf(one)))
      .toEqual(['INTERNAL_ERROR', 'TypeError', 'ENOENT', 'error']);
  });
});
