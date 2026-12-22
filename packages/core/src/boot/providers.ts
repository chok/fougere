import type { InstalledFrond } from './InstalledFrond.js';
import type { Container } from '@fougere/container';
import { DISPATCH } from './calls.js';
import { doorStepOf } from './doors.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { Frond } from '../descriptor/Frond.js';
import { realizationsOf } from '../descriptor/bases.js';
import { handlerOfFacade, isFacadeKey } from '../wire/Facade.js';
import { lifetimeOf } from '../lifetime.js';
import type { Diagnostic } from '../diagnostic.js';
import { isEnvKey } from '../module/value/Env.js';
import { linkOf, ownKeyOf, portBindings, hostPortChains, HOST_PORTS } from './ports.js';

/** Every provider of the frond, then each port it answers — what is left are the links in front of the host ports. */
export function registerProviders(installed: InstalledFrond): Map<string, ProviderEntry[]> {
  const { frond, scope, ownLogger, log, storages, assembly } = installed;
  const { container, fronds, options, boundPorts, refused, plugged } = assembly;
  const ports = { ...options.ports, ...frond.ports };
  const realizations = realizationsOf(frond);
  const hostPorts = hostPortChains(frond.providers, ports, refused);
  const links = new Set([...hostPorts.values()].flat());
  const registered = new Set<string>();
  for (const provider of frond.providers) {
    if (links.has(provider) || registered.has(nameOf(provider))) continue;
    registered.add(nameOf(provider));
    if (provider.abstract) {
      scope.declare(nameOf(provider));
      continue;
    }
    installed.registerClass(nameOf(provider), provider);
  }
  storages.registerRepositories();
  for (const [seam, links] of hostPorts) {
    boundPorts.add(seam);
    log.debug(`seam ${seam} → ${links.map((one) => one.ctor.name).join(' → ')} → the realization`);
    plugged.push({ point: seam, by: 'type', frond: frond.name, answers: [...links.map(nameOf), 'the realization'] });
  }
  for (const [port, chain] of portBindings([...frond.providers, ...realizations], (n) => scope.has(n) || scope.declares(n), ports, refused)) {
    if (chain.length === 0) continue;
    if (HOST_PORTS.has(port)) continue;
    const realization = chain.at(-1)!;
    const wraps = realization.deps.includes(port);
    const wrappers = wraps ? chain : chain.slice(0, -1);
    const facade = isFacadeKey(port) && (options.remotes || fronds.some((one) => one.handlers.some(({ ctor }) => ctor.name === handlerOfFacade(port))));
    if (wraps && !facade && !scope.has(port)) {
      refused.push(linkUnreached(realization, port, frond));
      continue;
    }
    let inner = wraps ? ownKeyOf(port) : nameOf(realization);
    if (wraps) scope.registerValue(inner, facade ? facadeLater(container, port) : scope.resolve(port));
    for (const wrapper of wrappers.slice(1).reverse()) {
      const deps = ownLogger(nameOf(wrapper), wrapper.deps).map((dep) => (dep === port ? inner : dep));
      inner = nameOf(wrapper);
      scope.replace(inner, linkOf(wrapper, port), { deps, ...lifetimeOf(wrapper.ctor) });
    }
    const outermost = chain[0]!;
    const outermostOptions = {
      deps: ownLogger(nameOf(outermost), outermost.deps).map((dep) => (dep === port ? inner : dep)),
      ...lifetimeOf(outermost.ctor),
    };
    const Outermost = linkOf(outermost, port);
    if (wrappers.length > 0) scope.replace(nameOf(outermost), Outermost, outermostOptions);
    if (scope.has(port)) scope.replace(port, Outermost, outermostOptions);
    else scope.register(port, Outermost, outermostOptions);
    boundPorts.add(port);
    log.debug(`port ${port} → ${chain.map((one) => one.ctor.name).join(' → ')}`);
    plugged.push({ point: port, by: 'type', frond: frond.name, answers: [...chain.map(nameOf), ...(wraps ? [innermostOf(port)] : [])] });
  }
  if (frond.providers.length > 0) {
    log.debug(`${frond.providers.length} provider(s): ${frond.providers.map(nameOf).join(', ')}`);
  }

  return hostPorts;
}

/** A facade found at the call: a link installs before the handlers it may stand in front of. */
function facadeLater(container: Container, key: string): object {
  return new Proxy({}, { get: (_, operation) => container.resolve<Record<PropertyKey, unknown>>(key)[operation] });
}

/** A link in front of something nothing answers. */
function linkUnreached(link: ProviderEntry, port: string, frond: Frond): Diagnostic {
  const handler = handlerOfFacade(port);

  return {
    severity: 'blocking',
    code: 'link-unreached',
    frond: frond.name,
    subject: nameOf(link),
    filePath: link.filePath,
    message: handler
      ? `${nameOf(link)} stands in front of ${port}, and no frond this process loads serves ${handler}. Check its name.`
      : `${nameOf(link)} stands in front of ${port}, and nothing in the frond '${frond.name}' answers ${port}.`,
  };
}

function innermostOf(port: string): string {
  const step = DISPATCH.covers(port) ? DISPATCH : doorStepOf(port);
  if (step) return step.innermost;
  if (isEnvKey(port)) return 'the source';

  return `the ${port} the frond had`;
}
