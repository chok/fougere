import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import { Splittability, type Misplaced } from './Splittability.js';

/** Whether this app survives being split into processes. */
export function verify(app: { fronds: readonly FrondDescriptor[] }): Misplaced[] {
  return new Splittability(Fronds.list(app.fronds)).violations();
}

/** The same verdict as an assertion, naming every rule that failed. */
export function assertSplittable(app: { fronds: readonly FrondDescriptor[] }): void {
  const violations = verify(app);
  if (violations.length === 0) return;

  const lines = violations.map((one) => `  [${one.code}] ${one.frond}/${one.subject}\n    ${one.message}\n    ${one.filePath}`);
  throw new Error(`${violations.length} problem(s) would break this app once its fronds run in separate processes:\n${lines.join('\n')}`);
}
