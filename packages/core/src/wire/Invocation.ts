import { Frozen } from './Frozen.js';
import type { InvocationContext } from './InvocationContext.js';

/** Canonical invocation shared by every entry and transport. */
export class Invocation implements InvocationContext {
  static readonly empty = Invocation.from();

  readonly params: Record<string, unknown>;
  readonly query: Record<string, unknown>;
  readonly input: unknown;
  readonly args?: readonly unknown[];
  readonly state: Record<string, unknown>;
  readonly trace?: string;
  readonly identity?: string;
  readonly caller?: string;
  readonly runAt?: number;
  readonly fromAnotherProcess?: true;

  private constructor(context: Partial<InvocationContext>) {
    this.params = Frozen.record(context.params);
    this.query = Frozen.record(context.query);
    this.input = Frozen.value(context.input);
    if (context.args !== undefined)
      this.args = Frozen.value(context.args) as readonly unknown[];
    this.state = context.state ?? {};
    if (context.trace !== undefined) this.trace = context.trace;
    if (context.identity !== undefined) this.identity = context.identity;
    if (context.caller !== undefined) this.caller = context.caller;
    if (context.runAt !== undefined) this.runAt = context.runAt;
    if (context.fromAnotherProcess) this.fromAnotherProcess = true;
    Object.freeze(this);
  }

  static from(context?: Partial<InvocationContext>): Invocation {
    return context instanceof Invocation ? context : new Invocation(context ?? {});
  }

  withInput(input: unknown): Invocation {
    return new Invocation({ ...this, input });
  }

  withState(state: Record<string, unknown>): Invocation {
    return new Invocation({ ...this, state });
  }
}
