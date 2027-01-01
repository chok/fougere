import { FougereError } from '@fougere/error';
import { validationErrorsOf } from '../../wire/validationErrorsOf.js';
import { ambient } from '#ambient';
import { dotted, RowLifecycle, type SchemaView } from '@fougere/schema';
import type { Logger } from '../../builtin/Logger.js';
import { WITHOUT_GLOBAL_INSTALL } from '../../command.js';
import { Invocation } from '../../wire/Invocation.js';
import type { Listener } from './Listener.js';

/** The operations of a facade, by its key. */
export type FacadeCalls = (facade: string) => Record<string, Function> | undefined;

interface Delivery {
  listener: Listener;
  answer: Promise<unknown>;
}

/** One event on its way, from what was announced to what each listener made of it. */
export class Announcement {
  /** The events being handed over around this one: what makes a loop visible. */
  private static readonly chain = ambient.slot<readonly string[]>('chain');

  private deliveries: readonly Delivery[] = [];

  constructor(
    private readonly event: string,
    private readonly calls: FacadeCalls,
    private readonly log: Logger,
  ) {}

  /** Fills what the entity fills at creation, which no announcer has to know. */
  stamp(announced: unknown, shape: SchemaView | undefined): unknown {
    const isRow =
      announced !== null && typeof announced === 'object' && !Array.isArray(announced);

    return shape && isRow
      ? new RowLifecycle(shape.getFields()).create(announced as Record<string, unknown>)
      : announced;
  }

  /** Hands the event to every listener at once, waiting for none. */
  deliver(payload: unknown, listeners: readonly Listener[]): void {
    const chain = Announcement.chain.current() ?? [];
    if (chain.includes(this.event)) this.refuseLoop(chain);
    if (listeners.length === 0) this.log.debug(`${this.event} — nobody listens`);

    this.deliveries = listeners.map((listener) => ({
      listener,
      answer: Announcement.chain.within([...chain, this.event], async () =>
        this.call(listener, payload),
      ),
    }));
  }

  /** Lets each finish on its own, a refusal said and going no further. */
  letFinish(): void {
    for (const { listener, answer } of this.deliveries)
      void answer.catch((cause: unknown) => this.logRefusal(listener, cause));
  }

  /** Waits for all of them and answers what they answered, or throws every refusal at once, `says` telling what that means. */
  async answers(says: (refused: string, total: number) => string): Promise<unknown[]> {
    const settled = await Promise.allSettled(this.deliveries.map(({ answer }) => answer));
    const refusals = settled.flatMap((result, at) =>
      result.status === 'rejected'
        ? [{ listener: this.deliveries[at]!.listener, cause: result.reason as unknown }]
        : [],
    );
    for (const { listener, cause } of refusals) this.logRefusal(listener, cause);

    if (refusals.length > 0) {
      const names = refusals.map(({ listener }) => listener).join(', ');
      throw new AggregateError(
        refusals.map(({ cause }) => cause),
        `${this.event} — ${refusals.length} of ${says(names, this.deliveries.length)}`,
      );
    }

    return settled.flatMap((result) =>
      result.status === 'fulfilled' && result.value != null ? [result.value] : [],
    );
  }

  private async call({ facade, op }: Listener, payload: unknown): Promise<unknown> {
    const calls = this.calls(facade);
    if (!calls) throw new Error(`${this.event} → ${facade} could not be reached`);

    return await calls[op]!({ ...Invocation.empty, input: payload });
  }

  private logRefusal(listener: Listener, cause: unknown): void {
    const line = `${this.event} → ${listener}`;
    const shape = this.refusedShape(cause);
    if (shape) this.log.error(line, shape);
    else this.log.error(line, FougereError.from(cause));
  }

  /** A shape refused is most often a copy older than the sender's. */
  private refusedShape(cause: unknown): string | undefined {
    const errors = validationErrorsOf(cause);
    if (!errors?.length) return undefined;

    return (
      `refused the shape — ${errors.map(({ path, message }) => `${dotted(path)}: ${message}`).join(', ')}.` +
      ` If '${this.event}' changed, this copy may be older than the sender's: re-run \`fougere sync\`. ${WITHOUT_GLOBAL_INSTALL}`
    );
  }

  private refuseLoop(chain: readonly string[]): never {
    throw new Error(
      `Events announced in a loop: ${[...chain, this.event].join(' → ')}. ` +
        'One of these subscribers announces an event that leads back here. Announce it somewhere else.',
    );
  }
}
