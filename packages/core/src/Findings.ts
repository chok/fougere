import { BootError } from './BootError.js';
import type { Logger } from './builtin/Logger.js';
import type { Diagnostic } from './diagnostic.js';

/** What a boot has found so far: its warnings are said once, and it stops on the rest, all at once. */
export class Findings {
  private readonly found: Diagnostic[] = [];

  private readonly alreadyWarned = new Set<Diagnostic>();

  constructor(private readonly log: Logger) {}

  push(...diagnostics: readonly Diagnostic[]): void {
    this.found.push(...diagnostics);
  }

  blocking(): Diagnostic[] {
    return this.found.filter((one) => one.severity === 'blocking');
  }

  isBlocking(): boolean {
    return this.blocking().length > 0;
  }

  /** To call where what follows needs everything so far to hold. */
  settle(): void {
    for (const one of this.found)
      if (one.severity === 'warning' && !this.alreadyWarned.has(one)) this.warn(one);
    BootError.refuse(this.found);
  }

  private warn(one: Diagnostic): void {
    this.alreadyWarned.add(one);
    this.log.warn(
      `[${one.code}] ${one.subject ? `${one.subject}: ` : ''}${one.message}`,
      ...(one.cause === undefined ? [] : [one.cause]),
    );
  }
}
