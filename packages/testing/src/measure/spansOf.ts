import type { App } from '@fougere/core';
import type { FinishedSpan } from '@fougere/observability';
import { Spans } from './Spans.js';

/**
 * The steps one call opened: the operation, then what ran under it.
 * Ex: `expect(op.selfMs).toBeLessThan(0.1 * op.ms)`.
 */
export async function spansOf(
  app: App,
  run: () => Promise<unknown>,
): Promise<FinishedSpan[]> {
  return (await Spans.for(app)).during(run);
}
