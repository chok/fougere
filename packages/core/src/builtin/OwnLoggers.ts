import type { Container } from '@fougere/container';
import type { Logger } from './Logger.js';

/**
 * Gives a class of a frond asking for `Logger` one named after it.
 * Ex: `app:blog:PricingService`.
 */
export class OwnLoggers {
  private readonly given = new Set<string>();

  /** `isReplaced`: a class of the frond answers `Logger`, and every class shares it whole. */
  constructor(
    private readonly scope: Container,
    private readonly isReplaced: boolean,
  ) {}

  /** A class's deps, its `Logger` replaced by its own. */
  depsOf(className: string, deps: readonly string[]): string[] {
    if (this.isReplaced || !deps.includes('Logger')) return [...deps];

    const key = `Logger:${className}`;
    if (!this.given.has(key))
      this.scope.registerValue(
        key,
        this.scope.resolve<Logger>('Logger').child(className),
      );
    this.given.add(key);

    return deps.map((dep) => (dep === 'Logger' ? key : dep));
  }
}
