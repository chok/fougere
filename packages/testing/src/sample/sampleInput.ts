import type { SchemaView } from '@fougere/schema';
import { Sample } from './Sample.js';
import type { SampleOptions } from './SampleOptions.js';

/**
 * A body a client could send, built from what the entity declares; `given` is kept as it is.
 * Ex: `sampleInput(Product, { sku: 'ABC-01' })`.
 */
export function sampleInput(
  entity: SchemaView,
  given: Record<string, unknown> = {},
  options: SampleOptions = {},
): Record<string, unknown> {
  return new Sample(entity, options).input(given);
}
