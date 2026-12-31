import { ErrorParser, FougereError, NotFoundError } from '@fougere/error';
import { describe, expect, it } from 'vitest';
import { RemoteFacade } from '../src/boot/RemoteFacade.js';
import { toPublicError } from '../src/index.js';
import { StateShape } from '../src/wire/StateShape.js';

/** A facade whose other process throws `error`, sent as it is written on the wire. */
const facadeThrowing = (error: FougereError) => {
  const route = { frond: 'box', outputs: new Map(), kinds: new Map([['find', 'query']]), transport: async () => { throw ErrorParser.parse(JSON.parse(JSON.stringify(error))); } };
  const router = { onSurface: async () => ({ route: async () => route }) };

  return new RemoteFacade('seat', router as never, () => [], StateShape.empty, () => [NotFoundError]);
};
const caught = (error: FougereError) => facadeThrowing(error).execute('find').then(() => undefined, (thrown: unknown) => thrown);

describe('an error another process threw', () => {
  it('stays private when it was, under the code of a public one the operation declares', async () => {
    class SeatsError extends FougereError {
      static override readonly code = 'NOT_FOUND';
    }
    const error = await caught(new SeatsError('/etc/seats.json'));

    expect(error).not.toBeInstanceOf(NotFoundError);
    expect(toPublicError(error).message).toBe('Internal error');
  });

  it('comes back under its class when it is public', async () => {
    const error = await caught(new NotFoundError('no seat 12'));

    expect(error).toBeInstanceOf(NotFoundError);
    expect(toPublicError(error).message).toBe('no seat 12');
  });
});
