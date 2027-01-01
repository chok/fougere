import { upperFirst } from '@fougere/schema';

/** The GraphQL types of a frond, whose name comes first so a neighbour never renames them. */
export class FrondTypeNames {
  constructor(private readonly frond: string) {}

  /**
   * An entity or an address.
   * Ex: `post` of `blog` is `BlogPost`.
   */
  nameFor(name: string): string {
    return `${upperFirst(this.frond)}${upperFirst(name)}`;
  }

  /**
   * What an operation answers when it is not an entity.
   * Ex: `post.digest` of `blog` is `BlogPostDigest`.
   */
  ofAnswer(address: string, operation: string): string {
    return `${this.nameFor(address)}${upperFirst(operation)}`;
  }
}
