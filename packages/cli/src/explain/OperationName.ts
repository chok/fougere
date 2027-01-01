import { Key, type EffectiveOperation } from '@fougere/core';

/**
 * An operation as a person names it, its frond and its surface when the name alone is not enough.
 * Ex: `post.publish`, `blog/post.publish`, `blog/public/post.publish`.
 */
export class OperationName {
  readonly address: string;

  readonly operation: string;

  private readonly frond?: string;

  private readonly surface?: string;

  constructor(readonly typed: string) {
    const [, qualifiers = '', address = '', operation = ''] =
      /^((?:[^/]+\/){0,2})([^/]+)\.([^./]+)$/.exec(typed) ?? [];
    if (!operation)
      throw new Error(
        `'${typed}' names no operation. Write post.publish, blog/post.publish or blog/public/post.publish.`,
      );

    [this.frond, this.surface] = qualifiers.split('/').filter(Boolean);
    this.address = Key.address(address);
    this.operation = operation;
  }

  names({ handler, name, frond, exposure }: EffectiveOperation): boolean {
    return (
      handler.address.toLowerCase() === this.address.toLowerCase() &&
      name === this.operation &&
      (!this.frond || frond === this.frond) &&
      (!this.surface || exposure.surfaces.includes(this.surface))
    );
  }
}
