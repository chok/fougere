import type { Ambient, Slot } from './ambient-port.js';

const empty: Slot<never> = { current: () => undefined, within: (_value, fn) => fn() };

/** The realization where a runtime hands no async context over: nothing is carried, and the boot says or refuses what needs it. */
export const ambient: Ambient = {
  degraded: true,

  slot: <T>(_name: string) => empty as Slot<T>,
};
