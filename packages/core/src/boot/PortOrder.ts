import { nameOf } from '../descriptor/FrondDescriptor.js';
import { PortChain } from '../descriptor/PortChain.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { Diagnostic } from '../diagnostic.js';

/** The order `ports:` gives a chain, and what is refused when it gives none and one is needed. */
export class PortOrder {
  constructor(
    private readonly declared: Readonly<Record<string, string | readonly string[]>>,
    private readonly refused: Diagnostic[],
  ) {}

  chainOf(port: string, candidates: readonly ProviderEntry[]): PortChain {
    const links = candidates.filter((candidate) => candidate.deps.includes(port));
    const realizations = candidates.filter((candidate) => !candidate.deps.includes(port));
    const providers = [...links, ...realizations];
    const declared = this.declared[port];
    if (declared !== undefined) return new PortChain(port, this.ordered(port, providers, [declared].flat()));

    if (realizations.length > 1) this.refuseTwoRealizations(port, realizations);
    if (links.length > 1) this.refuseUnordered(port, links, providers);

    return new PortChain(port, providers);
  }

  private ordered(port: string, providers: readonly ProviderEntry[], names: readonly string[]): ProviderEntry[] {
    return names.flatMap((name) => {
      const provider = providers.find((one) => nameOf(one) === name);
      if (!provider) this.refuseStranger(port, name, providers);

      return provider ?? [];
    });
  }

  private refuseStranger(port: string, name: string, providers: readonly ProviderEntry[]): void {
    this.refuse('port-not-extended', providers[0]?.filePath ?? 'fougere.config.ts', `ports: { ${port}: '${name}' }`,
      `No class ${name} extends or implements ${port}. These do: ${providers.map(nameOf).join(', ')}.`);
  }

  private refuseTwoRealizations(port: string, realizations: readonly ProviderEntry[]): void {
    const [first] = realizations;

    this.refuse('port-implemented-twice', first!.filePath, port,
      `${realizations.map(nameOf).join(' and ')} both extend ${port}. Pick one in fougere.config.ts: `
      + `ports: { ${port}: '${nameOf(first!)}' }.`);
  }

  private refuseUnordered(port: string, links: readonly ProviderEntry[], providers: readonly ProviderEntry[]): void {
    this.refuse('port-wrapped-twice', links[0]!.filePath, port,
      `${links.map(nameOf).join(' and ')} both wrap ${port}. Give the order in fougere.config.ts, `
      + `outermost first: ports: { ${port}: [${providers.map((one) => `'${nameOf(one)}'`).join(', ')}] }.`);
  }

  private refuse(code: string, filePath: string, subject: string, message: string): void {
    this.refused.push({ severity: 'blocking', code, filePath, subject, message });
  }
}
