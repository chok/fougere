import { Call } from '../wire/Call.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import type { DispatchPort } from '../dispatch/DispatchPort.js';
import { SurfaceAddress } from '../wire/SurfaceAddress.js';
import type { Transport } from '../wire/Transport.js';

/** The transport whose calls a dispatcher of this process answers. */
export function createTransportEntry(
  dispatcher: DispatchPort,
  surface?: string,
): Transport {
  return ({ address, op }, invocation) =>
    dispatcher.dispatch(
      new Call(
        new RouteAddress({
          operation: op,
          ...(surface === undefined && invocation.fromAnotherProcess
            ? SurfaceAddress.read(address)
            : { address, surface }),
        }),
        invocation,
      ),
    );
}
