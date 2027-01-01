import type { App } from './App.js';
import type { TargetLocks } from '../extension/TargetLock.js';
import type { Extension } from './Extension.js';
import type { Mount } from '../Mount.js';
import { StateShape } from '../wire/StateShape.js';

/** Runs application extensions up in order and down in reverse order. */
export class AppLifecycle {
  private readonly members: Extension[] = [];

  add(...extensions: readonly (Extension | undefined)[]): this {
    for (const extension of extensions) {
      if (!extension) continue;
      const index = this.members.findIndex((member) => member.name === extension.name);
      if (index === -1) this.members.push(extension);
      else this.members[index] = extension;
    }

    return this;
  }

  names(): string[] {
    return this.members.map((extension) => extension.name);
  }

  /** Read off the members that stay, so an extension replaced by name declares nothing. */
  state(): StateShape {
    return StateShape.fromDeclarations(this.members);
  }

  /** What answers under a path of its own, in the order it was declared. */
  mounts(): Mount[] {
    return this.members.flatMap((extension) => extension.mount ?? []);
  }

  /** What the last of them that brings some arbitrates with. */
  targetLocks(): TargetLocks | undefined {
    return this.members.findLast((extension) => extension.targetLocks)?.targetLocks;
  }

  async up(app: App): Promise<void> {
    for (const extension of this.members) await extension.up?.(app);
  }

  async down(app: App): Promise<void> {
    await AppLifecycle.closeAll(
      [...this.members].reverse().map((extension) => () => extension.down?.(app)),
      'extension(s) refused to release',
    );
  }

  /** Closes every level even when one refuses; the refusals leave together in one `AggregateError`. */
  static async closeAll(
    levels: readonly (() => unknown)[],
    refusals: string,
  ): Promise<void> {
    const refused: unknown[] = [];
    for (const level of levels) {
      try {
        await level();
      } catch (error) {
        if (error instanceof AggregateError) refused.push(...error.errors);
        else refused.push(error);
      }
    }

    if (refused.length > 0)
      throw new AggregateError(refused, `${refused.length} ${refusals}`);
  }
}
