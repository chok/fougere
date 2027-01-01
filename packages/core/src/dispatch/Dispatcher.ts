import { CARRIES_LINE } from '../builtin/LogLine.js';
import { call as running } from '../slots.js';
import type { Call } from '../wire/Call.js';
import { DispatchTransition } from './DispatchTransition.js';
import { DispatchLifecycle } from './DispatchLifecycle.js';
import type { DispatchPort } from './DispatchPort.js';
import type { Route } from './Route.js';
import type { RoutePolicy } from './RoutePolicy.js';
import { RouteRegistry } from './RouteRegistry.js';
import { RouteUnknownError } from './RouteUnknownError.js';
import type { InFlight } from './InFlight.js';
import type { Journal } from '../wire/Journal.js';

/**
 * Runs every call through the same lifecycle, and the port a wrapper stands in front of.
 * Ex: `Dispatcher` for its frond, `Dispatcher<PostHandler>` for that handler.
 */
export class Dispatcher<H = never> implements DispatchPort {
  declare private readonly standsAt?: H;

  constructor(
    private readonly routes: RouteRegistry,
    private readonly inFlight: InFlight,
    private readonly lifecycle = new DispatchLifecycle(),
    private readonly policy?: RoutePolicy,
    private readonly journalOf?: () => Journal | undefined,
  ) {}

  private async routeFor(call: Call): Promise<Route> {
    const known = this.routes.find(call.address);
    const resolved = known ?? (await this.routes.resolve(call.address));
    const route =
      resolved && (!this.policy || this.policy.accepts(resolved)) ? resolved : undefined;
    if (!route) {
      throw (
        this.policy?.notFound?.(call, this.routes) ??
        new RouteUnknownError(call, this.routes.servedAt(call, this.policy))
      );
    }

    return route;
  }

  private async keep(call: Call, runAt: number): Promise<undefined> {
    await this.routeFor(call);

    const journal = this.journalOf?.();
    if (!journal) {
      throw new Error(
        `${call.address.toString()} asks to run at ${new Date(runAt).toISOString()}, and nothing keeps it.` +
          ' Install a package answering Journal — @fougere/workflow.',
      );
    }

    await journal.keep(call, runAt);

    return undefined;
  }

  /** What it does is done for it; carrying a line is done for whoever wrote the line. */
  private running(call: Call, route: Route): Promise<unknown> {
    const owner = CARRIES_LINE.has(call.address.address) ? running.current() : call;

    return owner
      ? running.within(owner, async () => route.execute(call))
      : Promise.resolve(route.execute(call));
  }

  async dispatch(call: Call): Promise<unknown> {
    const { runAt } = call.invocation;
    if (runAt !== undefined) return this.keep(call, runAt);

    let route: Route | undefined;
    let release: (() => void) | undefined;
    const watched = this.lifecycle.observed();
    const request = watched ? this.lifecycle.request() : undefined;
    if (watched)
      this.lifecycle.publish(
        DispatchTransition.received(call, request, running.current()),
      );

    try {
      release = this.inFlight.enter(call.address.address, call.address.operation);
      route = await this.routeFor(call);

      if (watched)
        this.lifecycle.publish(DispatchTransition.resolved(call, route.kind, request));
      const result = await (watched ? this.running(call, route) : route.execute(call));
      if (watched)
        this.lifecycle.publish(DispatchTransition.completed(call, route.kind, request));

      return result;
    } catch (error) {
      if (watched)
        this.lifecycle.publish(
          DispatchTransition.failed(call, error, route?.kind, request),
        );
      throw error;
    } finally {
      if (watched)
        this.lifecycle.publish(DispatchTransition.settled(call, route?.kind, request));
      release?.();
    }
  }
}
