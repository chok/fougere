import type { FougereError } from '@fougere/error';
import type { Refused } from './Refused.js';

/** An error of one call, its code among those the operation can refuse with. */
export type RefusedError<Address extends string, Op extends string> = FougereError & {
  readonly code: Refused<Address, Op>;
};
