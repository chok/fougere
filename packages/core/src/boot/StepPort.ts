import { Key } from '../wire/Key.js';
import type { Container } from '@fougere/container';
import type { Frond } from '../descriptor/Frond.js';
import type { Plugged } from '../wire/Plugged.js';

interface PendingStep {
  next: () => Promise<unknown>;
  refused?: (failure: unknown) => unknown;
}

/** Where a step's chain stands: its key, and the addresses of the one handler it is bound to — none for the frond. */
interface Standing {
  key: string;
  at?: ReadonlySet<string>;
}

/**
 * The port of a step, whose realization is the rest of that step.
 * Ex: `Dispatcher` around a call, `Rest` around a REST request.
 *
 * Documented: [ports](https://fougere.dev/docs/concepts/port).
 */
export class StepPort {
  private readonly pendingSteps = new WeakMap<object, PendingStep>();
  /** What answers the port before anything stands in front of it. */
  readonly rest: Record<string, (value: object) => Promise<unknown>>;

  constructor(
    readonly port: string,
    readonly gesture: string,
    /** What a chain reaches last, as `fougere ports` says it. */
    readonly innermost: string,
  ) {
    this.rest = {
      [gesture]: (value) => {
        const step = this.pendingSteps.get(value);
        if (!step)
          throw new Error(
            `A wrapper in front of ${port} handed on a value it was not given. Hand the inner what you received.`,
          );

        return step.next();
      },
    };
  }

  /** Whether a key is this port — bare, or bound to a handler. */
  covers(key: string): boolean {
    return key === this.port || key.startsWith(`${this.port}<`);
  }

  /** What stands at this step for the frond once its wrappers are chained — the frond's chain first, then each handler's. */
  standing(frond: Frond, plugged: readonly Plugged[]): Standing[] {
    const chained = (key: string) =>
      plugged.some((one) => one.frond === frond.name && one.point === key);
    const byHandler = frond.handlerNames.flatMap((name) => {
      const key = Key.join(this.port, name);

      return chained(key)
        ? [
            {
              key,
              at: new Set(
                frond.handlers
                  .filter((one) => one.name === name)
                  .map((one) => one.address),
              ),
            },
          ]
        : [];
    });

    return [...(chained(this.port) ? [{ key: this.port }] : []), ...byHandler];
  }

  /** Hands one value to the chain under `key`, its innermost reaching `next`. */
  hand(
    scope: Container,
    key: string,
    value: object,
    next: () => Promise<unknown>,
    refused?: (failure: unknown) => unknown,
  ): Promise<unknown> {
    this.pendingSteps.set(value, { next, ...(refused && { refused }) });

    return scope.resolve<StepPort['rest']>(key)[this.gesture]!(value);
  }

  /** How the door a value arrived at says a refusal — what a wrapper there answers instead of throwing. */
  refusedAt(value: object): ((failure: unknown) => unknown) | undefined {
    return this.pendingSteps.get(value)?.refused;
  }
}
