import { addressOf, ambient, DispatchEvent, type App } from '@fougere/core';

/** The operations each operation this process ran called, wherever the one called answers. */
export class Calls {
  private static readonly during = ambient.slot<string>('operation');
  private readonly made: { by: string; to: string }[] = [];
  private addresses = new Map<string, string>();

  /** Reads the address each handler answers at, which a running operation names by its class. */
  know(app: App): void {
    this.addresses = new Map(app.fronds.flatMap((frond) =>
      frond.handlers.map((handler) => [`${frond.name}:${handler.name}`, handler.address] as const)));
  }

  /** Notes a call as this process dispatches it, which a call answered elsewhere is too. */
  readonly observer: Parameters<App['observe']>[0] = (event) => {
    if (event instanceof DispatchEvent && event.stage === 'received') this.note(`${event.call.address.address}.${event.call.address.operation}`);
  };

  /** What `operation` called, in order, as `address.op`. */
  of(operation: string): string[] {
    return this.made.filter((one) => one.by === operation).map((one) => one.to);
  }

  private note(to: string): void {
    const during = Calls.during.current();
    if (!during) return;
    const [frond, method] = during.split(':') as [string, string];
    const dot = method.lastIndexOf('.');
    const className = method.slice(0, dot);
    const address = this.addresses.get(`${frond}:${className}`) ?? addressOf(className);

    this.made.push({ by: `${address}.${method.slice(dot + 1)}`, to });
  }
}
