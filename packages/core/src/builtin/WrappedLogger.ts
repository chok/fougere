import type { Logger } from './Logger.js';

type Written = new (...args: unknown[]) => object;

/** A logger standing in front of another, whose children stand in front of that one's children. */
export class WrappedLogger {
  constructor(
    private readonly wrapper: object,
    private readonly args: readonly unknown[],
    private readonly position: number,
  ) {}

  /** Gives the wrapper a `child()` that builds it again. */
  keepChildren(Wrapper: Written): void {
    const inner = this.args[this.position] as Logger;
    const child = (name: string) => new Wrapper(...this.args.with(this.position, inner.child(name)));
    Object.defineProperty(this.wrapper, 'child', { value: child, configurable: true });
  }
}
