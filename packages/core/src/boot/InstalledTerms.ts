import { RegistryError, type Term } from '@fougere/registry';

/** A term in its registry, and the value it stands in place of. */
interface Installed {
  term: Term<unknown>;
  original: unknown;
}

/** The terms of the project this process runs, registered together and removed together. */
export class InstalledTerms {
  private static installed: Installed[] = [];

  /** Puts these in place of those before them, all or none, and hands back how to undo it. */
  static install(terms: readonly Term<unknown>[]): () => void {
    const former = InstalledTerms.installed.map(({ term }) => term);
    const undo = () => InstalledTerms.replaceBy(former);
    try {
      InstalledTerms.replaceBy(terms);
    } catch (refusal) {
      undo();
      throw refusal;
    }

    return undo;
  }

  /** Installs them for what `run` starts; when it fails, those before them come back. */
  static async installFor<R>(
    terms: readonly Term<unknown>[],
    run: () => Promise<R>,
  ): Promise<R> {
    const undo = InstalledTerms.install(terms);
    try {
      return await run();
    } catch (failure) {
      undo();
      throw failure;
    }
  }

  private static replaceBy(terms: readonly Term<unknown>[]): void {
    for (const installed of InstalledTerms.installed.splice(0).reverse())
      InstalledTerms.remove(installed);
    for (const term of terms) InstalledTerms.add(term);
  }

  private static add(term: Term<unknown>): void {
    const { registry, name, value, options } = term;
    const other = InstalledTerms.installed.find(
      (one) => one.term.registry === registry && one.term.name === name,
    );
    if (other && other.term !== term)
      throw new RegistryError(
        `Two files of this project state the ${registry.label} '${name}'. Keep one.`,
      );

    const original = registry.find(name);
    registry.register(name, value, options);
    InstalledTerms.installed.push({ term, original });
  }

  /** What the registry had under that name comes back. */
  private static remove({ term: { registry, name }, original }: Installed): void {
    if (original === undefined) registry.remove(name);
    else registry.register(name, original, { force: true });
  }
}
