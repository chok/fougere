import { BootError } from '../BootError.js';
import { RouteAddress } from '../wire/RouteAddress.js';
import type { Route } from './Route.js';
import type { Call } from '../wire/Call.js';
import type { RoutePolicy } from './RoutePolicy.js';
import type { RouteResolver } from './RouteResolver.js';

/** Every operation this app declares; one another process serves is resolved at each call, and never kept. */
export class RouteRegistry {
  private readonly byAddress = new Map<string, Route>();
  private readonly resolvers: RouteResolver[] = [];

  get size(): number {
    return this.byAddress.size;
  }

  register(route: Route): void {
    const key = route.address.key();
    const existing = this.byAddress.get(key);
    if (existing) {
      throw new BootError({
        code: 'address-taken',
        subject: route.address.toString(),
        message: `Route collision at '${route.address}': ${existing.kind} and ${route.kind}`,
      });
    }
    this.byAddress.set(key, route);
  }

  addResolver(resolver: RouteResolver): void {
    this.resolvers.push(resolver);
  }

  find(address: RouteAddress): Route | undefined {
    const exact = this.byAddress.get(address.key());
    if (exact || address.surface === undefined) return exact;

    const shared = this.byAddress.get(
      new RouteAddress({
        address: address.address,
        operation: address.operation,
      }).key(),
    );

    return shared?.kind === 'system' ? shared : undefined;
  }

  async resolve(address: RouteAddress): Promise<Route | undefined> {
    const known = this.find(address);
    if (known) return known;

    for (const resolver of this.resolvers) {
      const route = await resolver(address);
      if (route) return route;
    }

    return undefined;
  }

  routes(): Route[] {
    return [...this.byAddress.values()];
  }

  /** The operations this call could have asked for at its address, those of `policy` when one restricts them. */
  servedAt({ address: { address, surface } }: Call, policy?: RoutePolicy): string[] {
    return this.routes()
      .filter((route) => !policy || policy.accepts(route))
      .filter(
        (route) =>
          route.address.address === address &&
          (route.kind === 'system' || route.address.surface === surface),
      )
      .map((route) => route.address.operation);
  }

  operationNames(address: string, surface?: string): string[] {
    return this.routes()
      .filter(
        (route) => route.address.address === address && route.address.surface === surface,
      )
      .map((route) => route.address.operation);
  }
}
