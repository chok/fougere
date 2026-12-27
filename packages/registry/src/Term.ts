import type { Registry } from './Registry.js';

/**
 * A word a project teaches a registry, put there with all the others when the app starts.
 * Ex: `export const slug = StringFormats.term('slug', …)`, from a `vocabulary/` file.
 */
export class Term<T> {
  constructor(
    readonly registry: Registry<T>,
    readonly name: string,
    readonly answer: T,
  ) {}
}
