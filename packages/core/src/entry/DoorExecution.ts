import { errorFrom, FougereError, outcomeOf } from '@fougere/error';
import { DoorTransition } from '../dispatch/DoorTransition.js';
import { DoorRequest } from '../wire/DoorRequest.js';
import { toPublicError } from '../wire/toPublicError.js';
import type { Door, DoorCycle, DoorState } from './door.js';

/** One request at a door, from what arrived to what the door answers; the calls it makes run inside it. */
export class DoorExecution<Received, Decoded, Answer> {
  private readonly request: DoorRequest;

  private readonly isObserved: boolean;

  /** What the door writes its caller's state in, `undefined` when it carries none. */
  private readonly carrier: unknown;

  private readonly state: DoorState | undefined;

  constructor(
    private readonly door: Door<Received, Decoded, Answer>,
    private readonly received: Received,
    private readonly cycle: DoorCycle,
  ) {
    this.request = DoorRequest.open(door.name);
    this.isObserved = cycle.lifecycle.observed();
    this.carrier = cycle.keeping && door.carries ? door.carrier?.(received) : undefined;
    this.state = cycle.keeping?.stateOf(this.request, this.carrier, door.carries);
  }

  run(): Promise<Answer> {
    return this.cycle.enterRequest(this.request, async () => {
      this.publish('received');
      await this.state?.read();
      const answer = await this.throughWrappers();
      this.publish('encoded');

      return answer;
    });
  }

  /** The wrappers standing at this door, outermost first, around the request itself. */
  private throughWrappers(): Promise<Answer> {
    const { address, name } = this.door;
    const wrappers = address ? (this.cycle.middlewaresAt?.(address) ?? []).filter((wrapper) => wrapper.door === name) : [];
    const refuse = (failure: unknown) => this.refuse(failure);

    return wrappers.reduceRight<() => Promise<Answer>>(
      (next, wrapper) => () => this.answering(async () => await wrapper.around(this.received, next, refuse) as Answer),
      () => this.answering(() => this.answer()),
    )();
  }

  private async answer(): Promise<Answer> {
    const decoded = await this.door.decode(this.received);
    this.publish('decoded');
    const result = await this.door.run(decoded);
    await this.state?.write();

    return this.door.encode({ answered: result }, this.received, this.carrier);
  }

  /** At a door a refusal is an answer, so the wrappers outside it still see one. */
  private async answering(step: () => Promise<Answer>): Promise<Answer> {
    try {
      return await step();
    } catch (failure) {
      return this.refuse(failure);
    }
  }

  private refuse(failure: unknown): Answer {
    if (this.isObserved) this.cycle.lifecycle.publish(DoorTransition.failed(this.request, failure));

    return this.door.encode({ refused: this.refusalOf(failure) }, this.received, this.carrier);
  }

  /** What the caller may read of a failure: all of it for the operator, no internal error for anyone else. */
  private refusalOf(failure: unknown): FougereError {
    const refusal = failure instanceof FougereError
      ? failure
      : new FougereError((failure as Error)?.message ?? String(failure), { cause: failure });
    if (this.door.trusted) return refusal;

    return outcomeOf(refusal).outcome === 'refused' ? refusal : errorFrom(toPublicError(refusal));
  }

  private publish(stage: 'received' | 'decoded' | 'encoded'): void {
    if (this.isObserved) this.cycle.lifecycle.publish(DoorTransition[stage](this.request));
  }
}
