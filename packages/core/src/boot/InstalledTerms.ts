import type { Term } from '@fougere/registry';

/** The terms of the project this process runs, registered together and removed together. */
export class InstalledTerms {
  private static terms: readonly Term<unknown>[] = [];

  /** Puts these in place of those before them, all or none, and hands back how to undo it. */
  static install(terms: readonly Term<unknown>[]): () => void {
    const former = InstalledTerms.terms;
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
  static async installFor<R>(terms: readonly Term<unknown>[], run: () => Promise<R>): Promise<R> {
    const undo = InstalledTerms.install(terms);
    try {
      return await run();
    } catch (failure) {
      undo();
      throw failure;
    }
  }

  private static replaceBy(terms: readonly Term<unknown>[]): void {
    for (const { registry, name } of InstalledTerms.terms) registry.remove(name);
    InstalledTerms.terms = [];
    for (const term of terms) {
      term.registry.register(term.name, term.value);
      InstalledTerms.terms = [...InstalledTerms.terms, term];
    }
  }
}
