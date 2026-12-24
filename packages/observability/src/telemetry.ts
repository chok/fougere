import { Exporter } from './export/Exporter.js';
import { Step } from './trace/Step.js';

/**
 * Sends what is waiting now, for a host that stops at its answer.
 * Ex: `ctx.waitUntil(flushTelemetry())` in a Worker.
 */
export function flushTelemetry(): Promise<void> {
  return Exporter.flushAll();
}

/** How many operations are running in this process. */
export function activeCalls(): number {
  return Step.active;
}
