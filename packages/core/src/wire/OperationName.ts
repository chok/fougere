import type { OperationKind } from './OperationKind.js';
import { Verbs } from './Verbs.js';

/**
 * The name of an operation, and what it tells when nothing else does.
 * Ex: `new OperationName('getOrCreatePost').words` is `['get', 'or', 'create', 'post']`.
 */
export class OperationName {
  private static readonly CONNECTORS = new Set(['and', 'or', 'then']);

  private static readonly REMOVING = new Set(['delete', 'remove']);

  readonly words: readonly string[];

  constructor(name: string) {
    this.words = name
      .replace(/([a-z\d])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^A-Za-z\d]+/)
      .filter(Boolean)
      .map((word) => word.toLowerCase());
  }

  /**
   * It reads when every verb it uses is a read verb; anything else is a command.
   * Ex: `listAndCount` reads, `listAndPurge` is a command.
   *
   * Documented: [business logic](https://fougere.dev/tutorial/3-a-rule).
   */
  get kind(): OperationKind {
    const { verbs } = this;

    return verbs.length > 0 && verbs.every((verb) => Verbs.find(verb) === 'query')
      ? 'query'
      : 'command';
  }

  isRemoval(): boolean {
    return OperationName.REMOVING.has(this.words[0] ?? '');
  }

  /** The first word, and the one after each `and`, `or`, `then`. */
  private get verbs(): readonly string[] {
    return this.words.filter(
      (_, at) => at === 0 || OperationName.CONNECTORS.has(this.words[at - 1]!),
    );
  }
}
