import type { DoorRequest } from '../wire/DoorRequest.js';

export type DoorStage = 'received' | 'decoded' | 'encoded' | 'failed';

/** Immutable transition of one request at a door, observed beside the calls it makes. */
export class DoorTransition {
  private constructor(
    readonly stage: DoorStage,
    readonly request: DoorRequest,
    readonly error?: unknown,
  ) {
    Object.freeze(this);
  }

  static received(request: DoorRequest): DoorTransition {
    return new DoorTransition('received', request);
  }

  static decoded(request: DoorRequest): DoorTransition {
    return new DoorTransition('decoded', request);
  }

  static encoded(request: DoorRequest): DoorTransition {
    return new DoorTransition('encoded', request);
  }

  static failed(request: DoorRequest, error: unknown): DoorTransition {
    return new DoorTransition('failed', request, error);
  }
}
