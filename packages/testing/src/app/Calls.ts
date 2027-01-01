import { Key, ambient, DispatchTransition, type App } from '@fougere/core';

/** The operations each operation this process ran called, wherever the one called answers. */
export class Calls {
  private static readonly running = ambient.slot<string>('operation');

  private readonly calls: { caller: string; operation: string }[] = [];

  /** The address each handler answers at, which a running operation names by its class. */
  private readonly addresses: ReadonlyMap<string, string>;

  private constructor(app: App) {
    this.addresses = new Map(
      app.fronds.flatMap((frond) =>
        frond.handlers.map(
          (handler) => [`${frond.name}:${handler.name}`, handler.address] as const,
        ),
      ),
    );
  }

  /** Notes every call `app` makes from now on, one answered elsewhere included. */
  static watch(app: App): Calls {
    const calls = new Calls(app);
    app.observe((transition) => {
      if (transition instanceof DispatchTransition && transition.stage === 'received')
        calls.note(transition);
    });

    return calls;
  }

  /** What `operation` called, in order, as `address.op`. */
  madeBy(operation: string): string[] {
    return this.calls
      .filter(({ caller }) => caller === operation)
      .map((call) => call.operation);
  }

  private note({
    call: {
      address: { address, operation },
    },
  }: DispatchTransition): void {
    const running = Calls.running.current();
    if (running)
      this.calls.push({
        caller: this.addressed(running),
        operation: `${address}.${operation}`,
      });
  }

  /** `blog:PostHandler.publish` as a caller names it, `post.publish`. */
  private addressed(running: string): string {
    const dot = running.lastIndexOf('.');
    const handler = running.slice(0, dot);

    return `${this.addresses.get(handler) ?? Key.address(handler.slice(handler.indexOf(':') + 1))}.${running.slice(dot + 1)}`;
  }
}
