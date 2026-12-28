import type { RegisterOptions, Registry } from './Registry.js';

/**
 * Ex: `export const slug = StringFormats.term('slug', …)`, from a `vocabulary/` file.
 */
export class Term<T> {
  constructor(
    readonly registry: Registry<T>,
    readonly name: string,
    readonly value: T,
    readonly options?: RegisterOptions,
  ) {}
}
