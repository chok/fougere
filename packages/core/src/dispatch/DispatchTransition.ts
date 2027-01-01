import type { Call } from '../wire/Call.js';
import type { RouteKind } from '../wire/RouteKind.js';
import type { DispatchStage } from './DispatchStage.js';
import type { DoorRequest } from '../wire/DoorRequest.js';

/** Immutable transition observed across one dispatch lifecycle. */
export class DispatchTransition {
  private constructor(
    readonly stage: DispatchStage,
    readonly call: Call,
    readonly routeKind?: RouteKind,
    readonly error?: unknown,
    /** The request at a door this call was made within — absent for a call no door received. */
    readonly request?: DoorRequest,
    /** The call it was made inside, known when it is received. */
    readonly parent?: Call,
  ) {
    Object.freeze(this);
  }

  static received(call: Call, request?: DoorRequest, parent?: Call): DispatchTransition {
    return new DispatchTransition(
      'received',
      call,
      undefined,
      undefined,
      request,
      parent,
    );
  }

  static resolved(
    call: Call,
    routeKind: RouteKind,
    request?: DoorRequest,
  ): DispatchTransition {
    return new DispatchTransition('resolved', call, routeKind, undefined, request);
  }

  static completed(
    call: Call,
    routeKind: RouteKind,
    request?: DoorRequest,
  ): DispatchTransition {
    return new DispatchTransition('completed', call, routeKind, undefined, request);
  }

  static failed(
    call: Call,
    error: unknown,
    routeKind?: RouteKind,
    request?: DoorRequest,
  ): DispatchTransition {
    return new DispatchTransition('failed', call, routeKind, error, request);
  }

  static settled(
    call: Call,
    routeKind?: RouteKind,
    request?: DoorRequest,
  ): DispatchTransition {
    return new DispatchTransition('settled', call, routeKind, undefined, request);
  }
}
