import { UnauthorizedError } from '@fougere/core';

export function signInFirst(): never {
  throw new UnauthorizedError('Sign in first.');
}
