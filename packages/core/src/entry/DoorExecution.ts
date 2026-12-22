import { DoorEvent } from '../dispatch/DoorEvent.js';
import type { KeptState } from '../module/state/KeptState.js';
import { DoorRequest } from '../wire/DoorRequest.js';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';
import { toPublicError } from '../wire/http-error.js';
import type { Door, DoorCycle } from './door.js';

/** One request at a door, from what arrived to what the door answers; the calls it makes run inside it. */
export class DoorExecution<Received, Decoded, Answer> {
  private readonly request: DoorRequest;

  private readonly isObserved: boolean;

  /** What the door writes its caller's state in, `undefined` when it carries none. */
  private readonly carrier: unknown;

  private readonly kept: KeptState | undefined;

  constructor(
    private readonly door: Door<Received, Decoded, Answer>,
    private readonly received: Received,
    private readonly cycle: DoorCycle,
  ) {
    this.request = DoorRequest.open(door.name);
    this.isObserved = cycle.lifecycle.observed();
    this.carrier = cycle.keeping && door.carries ? door.carrier?.(received) : undefined;
    this.kept = cycle.keeping?.keptBy(this.request, this.carrier, door.carries);
  }

  run(): Promise<Answer> {
    return this.cycle.enterRequest(this.request, async () => {
      this.publish('received');
      await this.kept?.read();
      const answer = await this.throughLinks();
      this.publish('encoded');

      return answer;
    });
  }

  /** The links standing at this door, outermost first, around the request itself. */
  private throughLinks(): Promise<Answer> {
    const { address, name } = this.door;
    const links = address ? (this.cycle.middlewaresAt?.(address) ?? []).filter((link) => link.door === name) : [];
    const refuse = (failure: unknown) => this.refuse(failure);

    return links.reduceRight<() => Promise<Answer>>(
      (next, link) => () => this.answering(async () => await link.around(this.received, next, refuse) as Answer),
      () => this.answering(() => this.answer()),
    )();
  }

  private async answer(): Promise<Answer> {
    const decoded = await this.door.decode(this.received);
    this.publish('decoded');
    const answered = await this.door.run(decoded);
    await this.kept?.write();

    return this.door.encode({ answered }, this.received, this.carrier);
  }

  /** At a door a refusal is an answer, so the links outside it still see one. */
  private async answering(step: () => Promise<Answer>): Promise<Answer> {
    try {
      return await step();
    } catch (failure) {
      return this.refuse(failure);
    }
  }

  private refuse(failure: unknown): Answer {
    if (this.isObserved) this.cycle.lifecycle.publish(DoorEvent.failed(this.request, failure));

    return this.door.encode({ refused: this.refusalOf(failure) }, this.received, this.carrier);
  }

  /** What the caller may read of a failure: all of it for the operator, no internal error for anyone else. */
  private refusalOf(failure: unknown): FougereError {
    const refusal = failure instanceof FougereError
      ? failure
      : new FougereError({ code: ErrorCode.INTERNAL_ERROR, message: (failure as Error)?.message ?? String(failure), cause: failure });
    if (this.door.trusted || refusal.code !== ErrorCode.INTERNAL_ERROR) return refusal;

    return new FougereError(toPublicError(refusal));
  }

  private publish(stage: 'received' | 'decoded' | 'encoded'): void {
    if (this.isObserved) this.cycle.lifecycle.publish(DoorEvent[stage](this.request));
  }
}
