import type { Resolver } from '../../axis/Resolver.js';
import type { Format } from '../../lib/Format.js';

export interface CardForm<Declared = unknown, Wire = unknown> {
  readonly format: Format<Wire>;

  describe(value: Declared, key: string): Wire | undefined;

  reconstruct(wire: Wire, resolve?: Resolver): Declared;
}
