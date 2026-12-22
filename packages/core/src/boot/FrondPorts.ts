import type { RegisterOptions } from '@fougere/container';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { PortChain } from '../descriptor/PortChain.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import { lifetimeOf } from '../lifetime.js';
import { isEnvKey } from '../module/value/Env.js';
import { handlerOfFacade, isFacadeKey } from '../wire/Facade.js';
import { CallStep } from './CallStep.js';
import { DoorStep } from './DoorStep.js';
import type { InstalledFrond } from './InstalledFrond.js';
import { PortLink } from './PortLink.js';
import { PortOrder } from './PortOrder.js';

interface Registration {
  ctor: ProviderEntry['ctor'];
  options: RegisterOptions;
}

/** The services of a frond, and what each port it uses is answered by. */
export class FrondPorts {
  /** The ports whose realization is handed in rather than declared: a class can only stand in front of them. */
  static readonly HOST_PORTS: ReadonlySet<string> = new Set(['Storage']);

  private readonly order: PortOrder;

  private hostChains: readonly PortChain[] = [];

  constructor(private readonly installed: InstalledFrond, private readonly parent: FrondPorts | undefined) {
    const { frond, assembly: { options, refused } } = installed;

    this.order = new PortOrder({ ...options.ports, ...frond.ports }, refused);
  }

  register(): void {
    const { frond, log, storages } = this.installed;

    this.hostChains = this.chainHostPorts();
    this.registerServices();
    storages.registerRepositories();
    for (const chain of this.hostChains) this.sayAnswered(chain, 'the realization');
    for (const chain of this.chainPorts()) this.bind(chain);

    if (frond.providers.length > 0) {
      log.debug(`${frond.providers.length} provider(s): ${frond.providers.map(nameOf).join(', ')}`);
    }
  }

  /** The realization of a host port behind this frond's links, themselves behind its parent's. */
  inFrontOf<T extends object>(port: string, realization: T, resolve: (dependency: string) => unknown): T {
    const own = this.ownLinks(port).reduceRight((inner, link) => new PortLink(link, port).over(inner, resolve), realization);

    return this.parent?.inFrontOf(port, own, resolve) ?? own;
  }

  /** What stands in front of a host port here, its parent's links first. */
  linksOf(port: string): readonly ProviderEntry[] {
    return [...this.parent?.linksOf(port) ?? [], ...this.ownLinks(port)];
  }

  private ownLinks(port: string): readonly ProviderEntry[] {
    return this.hostChains.filter((chain) => chain.port === port).flatMap((chain) => chain.links);
  }

  /** Each class under its own name; those in front of a host port are built with the realization. */
  private registerServices(): void {
    const { frond, scope } = this.installed;
    const links = new Set(this.hostChains.flatMap((chain) => chain.links));
    const names = frond.providers.map(nameOf);
    const services = frond.providers.filter((provider, at) => !links.has(provider) && names.indexOf(nameOf(provider)) === at);

    for (const service of services) {
      if (service.abstract) scope.declare(nameOf(service));
      else this.installed.registerClass(nameOf(service), service);
    }
  }

  private chainHostPorts(): PortChain[] {
    const linked = this.installed.frond.providers
      .map((provider) => ({ provider, port: this.hostPortOf(provider) }))
      .filter(({ provider, port }) => port !== undefined && this.asksFor(port, provider));
    const byPort = Map.groupBy(linked, ({ port }) => port!);

    return [...byPort].map(([port, links]) => this.order.chainOf(port, links.map(({ provider }) => provider)));
  }

  private hostPortOf(provider: ProviderEntry): string | undefined {
    const parent = Object.getPrototypeOf(provider.ctor) as { name?: string } | null;

    return [...provider.implements ?? [], parent?.name].find((port) => port !== undefined && FrondPorts.HOST_PORTS.has(port));
  }

  private asksFor(port: string, provider: ProviderEntry): boolean {
    if (provider.deps.includes(port)) return true;

    this.installed.assembly.refused.push({
      severity: 'blocking',
      code: 'seam-not-wrapped',
      filePath: provider.filePath,
      subject: nameOf(provider),
      message: `${nameOf(provider)} extends ${port} but takes no ${port}. To wrap it, take it: `
        + `constructor(private inner: ${port}). To keep rows somewhere new, register a source type instead (Sources.register).`,
    });

    return false;
  }

  private chainPorts(): PortChain[] {
    const { frond, scope } = this.installed;
    const candidates = frond.portCandidates((name) => scope.has(name) || scope.declares(name));

    return candidates.entries
      .filter(([port]) => !FrondPorts.HOST_PORTS.has(port))
      .map(([port, providers]) => this.order.chainOf(port, providers))
      .filter((chain) => !chain.isEmpty());
  }

  /** Registers each link in front of the next one, and the outermost under the port. */
  private bind(chain: PortChain): void {
    const { scope } = this.installed;
    const { port, links, realization } = chain;
    if (!realization && !this.isAnswered(port)) {
      this.refuseUnreached(chain);

      return;
    }

    let inner = realization ? nameOf(realization) : this.setAside(port);
    let answer = realization && this.registrationOf(realization, port, inner);
    for (const link of links.toReversed()) {
      answer = this.registrationOf(link, port, inner);
      inner = nameOf(link);
      scope.replace(inner, answer.ctor, answer.options);
    }

    if (scope.has(port)) scope.replace(port, answer!.ctor, answer!.options);
    else scope.register(port, answer!.ctor, answer!.options);
    this.sayAnswered(chain, realization ? undefined : this.innermostOf(port));
  }

  private registrationOf(provider: ProviderEntry, port: string, inner: string): Registration {
    const deps = this.installed.ownLoggers.depsOf(nameOf(provider), provider.deps);

    return {
      ctor: new PortLink(provider, port).ctor,
      options: { deps: deps.map((dependency) => (dependency === port ? inner : dependency)), ...lifetimeOf(provider.ctor) },
    };
  }

  private isAnswered(port: string): boolean {
    return this.isServedFacade(port) || this.installed.scope.has(port);
  }

  private isServedFacade(port: string): boolean {
    const { fronds, options } = this.installed.assembly;
    if (!isFacadeKey(port)) return false;

    const handler = handlerOfFacade(port);

    return options.remotes !== undefined || fronds.some((frond) => frond.handlers.some(({ ctor }) => ctor.name === handler));
  }

  /** Keeps what the scope answered before a link took the port, under a key of its own. */
  private setAside(port: string): string {
    const { scope } = this.installed;
    const key = `held:${port}`;
    scope.registerValue(key, this.isServedFacade(port) ? this.facadeAtCall(port) : scope.resolve(port));

    return key;
  }

  /** A facade found at the call: a link installs before the handlers it may stand in front of. */
  private facadeAtCall(port: string): object {
    const { container } = this.installed.assembly;

    return new Proxy({}, { get: (_, operation) => container.resolve<Record<PropertyKey, unknown>>(port)[operation] });
  }

  /** What a chain with no realization of its own reaches last, as `fougere ports` says it. */
  private innermostOf(port: string): string {
    const step = [CallStep.DISPATCHER, ...DoorStep.all()].find((one) => one.covers(port));
    if (step) return step.innermost;

    return isEnvKey(port) ? 'the source' : `the ${port} the frond had`;
  }

  private sayAnswered(chain: PortChain, innermost?: string): void {
    const { frond, log, assembly: { boundPorts, plugged } } = this.installed;

    boundPorts.add(chain.port);
    plugged.push({ point: chain.port, by: 'type', frond: frond.name, answers: [...chain.names, ...(innermost ? [innermost] : [])] });
    log.debug(`port ${chain.port} → ${chain}${innermost ? ` → ${innermost}` : ''}`);
  }

  private refuseUnreached({ port, providers }: PortChain): void {
    const { frond, assembly: { refused } } = this.installed;
    const link = providers.at(-1)!;
    const handler = handlerOfFacade(port);

    refused.push({
      severity: 'blocking',
      code: 'link-unreached',
      frond: frond.name,
      subject: nameOf(link),
      filePath: link.filePath,
      message: handler
        ? `${nameOf(link)} stands in front of ${port}, and no frond this process loads serves ${handler}. Check its name.`
        : `${nameOf(link)} stands in front of ${port}, and nothing in the frond '${frond.name}' answers ${port}.`,
    });
  }
}
