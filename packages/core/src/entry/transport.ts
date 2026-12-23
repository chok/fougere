import { Call } from '../wire/Call.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import type { DispatchPort } from '../dispatch/DispatchPort.js';
import { SurfaceAddress } from '../wire/SurfaceAddress.js';
import type { Transport } from '../wire/Transport.js';

/** Adapts the historical transport signature to the canonical dispatch port. */
export function createTransportEntry(dispatcher: DispatchPort, surface?: string): Transport {
  return (legacy, invocation) => dispatcher.dispatch(new Call(
    new RouteAddress({
      operation: legacy.op,
      ...(surface === undefined && invocation.fromAnotherProcess
        ? SurfaceAddress.read(legacy.address)
        : { address: legacy.address, surface }),
    }),
    invocation,
  ));
}
