import type { Diagnostic } from '../diagnostic.js';
import type { Frond } from '../descriptor/Frond.js';

/** Refuses a constructor that takes more arguments than its `deps`. */
export function refuseArityDrift(frond: Frond, refused: Diagnostic[]): void {
  for (const { ctor, deps, filePath } of frond.classes) {
    if (ctor.length <= deps.length) continue;

    refused.push({
      severity: 'blocking',
      code: 'constructor-arity',
      filePath,
      frond: frond.name,
      subject: ctor.name,
      message: `${ctor.name}'s constructor takes ${ctor.length} parameter(s), but only ${deps.length} `
        + `${deps.length === 1 ? 'is' : 'are'} typed (${deps.join(', ') || 'none'}). Type each parameter, `
        + 'or the others receive undefined.',
    });
  }
}
