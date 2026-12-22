import { Failure } from '@fougere/error';
import { validationErrorsOf } from '../../wire/validationErrorsOf.js';
import { ambient } from '#ambient';
import { applyCreate, dotted, type SchemaView } from '@fougere/schema';
import type { Logger } from '../../builtin/Logger.js';
import { WITHOUT_GLOBAL_INSTALL } from '../../command.js';
import { Invocation } from '../../wire/Invocation.js';
import type { Listener } from './Listener.js';

/** The operations of a facade, by its key. */
export type FacadeCalls = (facade: string) => Record<string, Function> | undefined;

interface Handed {
  listener: Listener;
  answer: Promise<unknown>;
}

/** One fact on its way, from what was announced to what each listener made of it. */
export class Announcement {
  /** The facts being handed over around this one: what makes a loop visible. */
  private static readonly chain = ambient.slot<readonly string[]>('chain');

  private handed: readonly Handed[] = [];

  constructor(private readonly fact: string, private readonly calls: FacadeCalls, private readonly log: Logger) {}

  /** Fills what the entity fills at creation, which no announcer has to know. */
  stamp(announced: unknown, shape: SchemaView | undefined): unknown {
    const isRow = announced !== null && typeof announced === 'object' && !Array.isArray(announced);

    return shape && isRow ? applyCreate(shape.getFields(), announced as Record<string, unknown>) : announced;
  }

  /** Runs the fact through its pipes, each reading what the one before answered. */
  async finish(payload: unknown, pipes: readonly Listener[]): Promise<unknown> {
    let finished = payload;
    for (const pipe of pipes) {
      finished = await this.call(pipe, finished);
      if (finished === null || finished === undefined) {
        throw new Error(`${pipe} takes Pipe<${this.fact}> and returned nothing. It must return the fact, changed or as it is.`);
      }
    }

    return finished;
  }

  /** Hands the fact to every listener at once, waiting for none. */
  hand(payload: unknown, listeners: readonly Listener[]): void {
    const chain = Announcement.chain.current() ?? [];
    if (chain.includes(this.fact)) this.refuseLoop(chain);
    if (listeners.length === 0) this.log.debug(`${this.fact} — nobody listens`);

    this.handed = listeners.map((listener) => ({
      listener,
      answer: Announcement.chain.within([...chain, this.fact], async () => this.call(listener, payload)),
    }));
  }

  /** Lets each finish on its own, a refusal said and going no further. */
  letFinish(): void {
    for (const { listener, answer } of this.handed) void answer.catch((cause: unknown) => this.sayRefused(listener, cause));
  }

  /** Waits for all of them and answers what they answered, or throws every refusal at once, `says` telling what that means. */
  async answers(says: (refused: string, total: number) => string): Promise<unknown[]> {
    const settled = await Promise.allSettled(this.handed.map(({ answer }) => answer));
    const refusals = settled.flatMap((result, at) =>
      (result.status === 'rejected' ? [{ listener: this.handed[at]!.listener, cause: result.reason as unknown }] : []));
    for (const { listener, cause } of refusals) this.sayRefused(listener, cause);

    if (refusals.length > 0) {
      const names = refusals.map(({ listener }) => listener).join(', ');
      throw new AggregateError(refusals.map(({ cause }) => cause), `${this.fact} — ${refusals.length} of ${says(names, this.handed.length)}`);
    }

    return settled.flatMap((result) => (result.status === 'fulfilled' && result.value != null ? [result.value as unknown] : []));
  }

  private async call({ facade, op }: Listener, payload: unknown): Promise<unknown> {
    const calls = this.calls(facade);
    if (!calls) throw new Error(`${this.fact} → ${facade} could not be reached`);

    return await calls[op]!({ ...Invocation.empty, input: payload });
  }

  private sayRefused(listener: Listener, cause: unknown): void {
    const line = `${this.fact} → ${listener}`;
    const shape = this.refusedShape(cause);
    if (shape) this.log.error(line, shape);
    else Failure.of(cause).write(line, cause, (text, ...args) => this.log.error(text, ...args));
  }

  /** A shape refused is most often a copy older than the sender's. */
  private refusedShape(cause: unknown): string | undefined {
    const errors = validationErrorsOf(cause);
    if (!errors?.length) return undefined;

    return `refused the shape — ${errors.map(({ path, message }) => `${dotted(path)}: ${message}`).join(', ')}.`
      + ` If '${this.fact}' gained a field, this copy is older than the sender's: re-run \`fougere sync\`. ${WITHOUT_GLOBAL_INSTALL}`;
  }

  private refuseLoop(chain: readonly string[]): never {
    throw new Error(
      `Facts announced in a loop: ${[...chain, this.fact].join(' → ')}. `
      + 'One of these subscribers announces a fact that leads back here. Announce it somewhere else.',
    );
  }
}
