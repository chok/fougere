import type { FrondDescriptor } from '@fougere/core/descriptor';
import { LoadScenario, type LoadedOperation } from './scenario/LoadScenario.js';
import type { LoadOptions } from './scenario/LoadOptions.js';

/** Every operation the app answers, with a body for those that take one. */
export function reachableOps(
  app: { fronds: readonly FrondDescriptor[] },
  options: Omit<LoadOptions, 'facade'> = {},
): LoadedOperation[] {
  return new LoadScenario(app.fronds, options).operations();
}

/** A k6 scenario, written from what the app answers. */
export function loadScript(
  app: { fronds: readonly FrondDescriptor[] },
  options: LoadOptions = {},
): string {
  return new LoadScenario(app.fronds, options).script();
}

export type { LoadOptions } from './scenario/LoadOptions.js';
export type { LoadedOperation } from './scenario/LoadScenario.js';
