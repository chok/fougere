import { Registry } from '@fougere/registry';
import type { BoundaryRules } from './Boundary.js';
import type { Decoder } from './Decoder.js';
import type { Encoder } from './Encoder.js';

/**
 * The conversions a field may name, for its way in and its way out.
 * Ex: `Boundaries.decoders.register('fromCents', (cents) => ({ value: cents / 100 }))`.
 */
export const Boundaries = {
  decoders: new Registry<Decoder>(
    'boundary decoder',
    'call Boundaries.decoders.register(name, fn)',
  ),
  encoders: new Registry<Encoder>(
    'boundary encoder',
    'call Boundaries.encoders.register(name, fn)',
  ),
  aliases: new Registry<BoundaryRules>('boundary alias'),
};

Boundaries.decoders.register('isoDate', (value) => {
  if (value instanceof Date) return { value };
  if (typeof value !== 'string') return { message: 'Expected a date' };
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? { message: 'Invalid date' } : { value: date };
});
Boundaries.encoders.register('isoDate', (value) =>
  value instanceof Date && !Number.isNaN(value.getTime()) ? value.toISOString() : value,
);
Boundaries.aliases.register('isoDate', {
  in: { decode: 'isoDate' },
  out: { encode: 'isoDate' },
});
