import { BootError } from '../BootError.js';
import { ForbiddenError } from '@fougere/error';
import type { Logger } from '../builtin/Logger.js';
import type { Fronds } from '../descriptor/Fronds.js';
import { DispatchLifecycle } from '../dispatch/DispatchLifecycle.js';
import { Dispatcher } from '../dispatch/Dispatcher.js';
import { DoorTransition } from '../dispatch/DoorTransition.js';
import { InFlight } from '../dispatch/InFlight.js';
import { LocalRoutePolicy } from '../dispatch/LocalRoutePolicy.js';
import { OperationRoute } from '../dispatch/OperationRoute.js';
import { RouteRegistry } from '../dispatch/RouteRegistry.js';
import { request } from '../slots.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import type { Call } from '../wire/Call.js';
import type { Journal } from '../wire/Journal.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import { RPC_ADDRESS, type RpcAnswer } from '../wire/RpcAnswer.js';

/** How this app sends a call: its routes, what runs around each, and the calls under way. */
export class AppDispatch {
  /** Counted at the one place every caller goes through, so releasing can wait for the work. */
  readonly inFlight = new InFlight();

  readonly routes = new RouteRegistry();

  readonly lifecycle: DispatchLifecycle;

  /** Follows the topology — an operation served here and one another process serves alike. */
  readonly dispatcher: Dispatcher;

  /** Stays home: what this process serves, and nothing else. */
  readonly localDispatcher: Dispatcher;

  /** What each opens keeps its own slot, so which is outside another says nothing. */
  private readonly contexts: AppMiddleware[] = [];

  private readonly middlewares: AppMiddleware[] = [];

  private readonly middlewaresByAddress = new Map<string, AppMiddleware[]>();

  constructor(log: Logger, fronds: Fronds, journal: () => Journal | undefined) {
    const { routes, inFlight } = this;
    const servedHere = new LocalRoutePolicy((surface) => fronds.servedNames(surface));

    this.lifecycle = new DispatchLifecycle(
      [],
      (error, transition) => {
        const subject =
          transition instanceof DoorTransition
            ? transition.request.door
            : transition.call.address.toString();
        log.error(`[dispatch-observer] ${transition.stage} ${subject}`, error);
      },
      request.current,
    );
    this.dispatcher = new Dispatcher(
      routes,
      inFlight,
      this.lifecycle,
      undefined,
      journal,
    );
    this.localDispatcher = new Dispatcher(
      routes,
      inFlight,
      this.lifecycle,
      servedHere,
      journal,
    );
  }

  /** Read at each call and never at boot, so a late registration still applies. */
  middlewaresOf(address: string): AppMiddleware[] {
    return [
      ...this.contexts,
      ...this.middlewares,
      ...(this.middlewaresByAddress.get(address) ?? []),
    ];
  }

  /** Opens a context around every call, outside every middleware. */
  within(context: AppMiddleware): void {
    this.contexts.push(context);
  }

  /** Takes a middleware on — around every address when none is named. */
  use(middleware: AppMiddleware, address?: string): void {
    if (address === undefined) this.middlewares.push(middleware);
    else
      this.middlewaresByAddress.set(address, [
        ...(this.middlewaresByAddress.get(address) ?? []),
        middleware,
      ]);
  }

  /** Serves an `rpc` operation to the other processes alone. */
  serveRpc(operation: string, answer: RpcAnswer): void {
    if (this.routes.find(this.rpc(operation))) {
      throw new BootError({
        code: 'rpc-operation-taken',
        subject: `rpc.${operation}`,
        message: `The rpc operation '${operation}' is already served. If two extensions serve it, keep one of them out of \`extensions:\`.`,
      });
    }

    this.serveSystem(operation, (call) => {
      if (!call.invocation.fromAnotherProcess) this.refuseSpokenHere(operation);

      return answer(call.invocation, call.address.surface);
    });
  }

  /** Serves an `rpc` operation to whoever asks — `discover`, which a page reads too. */
  serveSystem(operation: string, answer: (call: Call) => unknown): void {
    this.routes.register(new OperationRoute('system', this.rpc(operation), answer));
  }

  private rpc(operation: string): RouteAddress {
    return new RouteAddress({ address: RPC_ADDRESS, operation });
  }

  private refuseSpokenHere(operation: string): never {
    throw new ForbiddenError(
      `${RPC_ADDRESS}.${operation} is spoken between processes: neither a page nor the app itself sends it.`,
      { address: RPC_ADDRESS, operation },
    );
  }
}
