import {
  ambient,
  type App,
  type Call,
  type DispatchTransition,
  type DoorRequest,
} from '@fougere/core';

/** The calls and the events that went from one frond to another. */
export interface Crossing {
  from: string;
  to: string;
  calls: number;
  /** Announcements it received: whoever announces does not wait for them. */
  events: number;
  refused: number;
}

/** What one operation, asked from outside, made the fronds ask each other. */
export interface OperationRuns {
  operation: string;
  runs: number;
  /** The calls it waited for, by the two fronds of each. */
  crossings: { from: string; to: string; calls: number }[];
}

interface Running {
  frond: string;
  operation: string;
}

/** Counts, since the boot, what crosses from one frond to another — in one process as between two. */
export class FrondCrossings {
  /** The operation the process is running, as core names it: `shop:OrderHandler.place`. */
  private static readonly running = ambient.slot<string>('operation');

  private readonly byLabel: ReadonlyMap<string, Running>;

  private readonly frondAt: ReadonlyMap<string, string>;

  private readonly listeners: ReadonlySet<string>;

  private readonly crossings = new Map<string, Crossing>();

  private readonly crossingOf = new WeakMap<Call, Crossing>();

  private readonly runs = new Map<string, OperationRuns>();

  /** The operation each request at a door asked first, which every call it makes is counted for. */
  private readonly askedBy = new WeakMap<DoorRequest, string>();

  constructor(app: App) {
    const served = app.fronds
      .filter((frond) => !frond.fromExtension)
      .flatMap((frond) =>
        frond.handlers.flatMap(({ address }) =>
          [...(app.operationsFor(address)?.values() ?? [])].map((operation) => ({
            frond: frond.name,
            address,
            operation: `${address}.${operation.name}`,
            label: `${frond.name}:${operation.implementation.className}.${operation.implementation.method}`,
            isListener: operation.parameters.some(
              ({ binding }) => binding.source.kind === 'event',
            ),
          })),
        ),
      );

    this.byLabel = new Map(
      served.map(({ label, frond, operation }) => [label, { frond, operation }]),
    );
    this.frondAt = new Map(served.map(({ address, frond }) => [address, frond]));
    this.listeners = new Set(
      served.filter(({ isListener }) => isListener).map(({ operation }) => operation),
    );
  }

  record({ stage, call, request }: DispatchTransition): void {
    if (stage === 'failed') this.refuse(call);
    if (stage !== 'received') return;

    const { address, operation: name } = call.address;
    const operation = `${address}.${name}`;
    const to = this.frondAt.get(address);
    if (to === undefined) return;

    const label = FrondCrossings.running.current();
    const running = label === undefined ? undefined : this.byLabel.get(label);
    const isListener = this.listeners.has(operation);
    if (!isListener && (!request || !this.askedBy.has(request)))
      this.start(operation, request);
    if (running && running.frond !== to)
      this.cross(running, to, call, isListener, request);
  }

  between(): Crossing[] {
    return [...this.crossings.values()];
  }

  operations(): OperationRuns[] {
    return [...this.runs.values()];
  }

  private refuse(call: Call): void {
    const crossing = this.crossingOf.get(call);
    if (crossing) crossing.refused++;
  }

  private start(operation: string, request: DoorRequest | undefined): void {
    this.runsOf(operation).runs++;
    if (request) this.askedBy.set(request, operation);
  }

  private cross(
    { frond: from, operation }: Running,
    to: string,
    call: Call,
    isListener: boolean,
    request: DoorRequest | undefined,
  ): void {
    const key = `${from} ${to}`;
    const crossing = this.crossings.get(key) ?? {
      from,
      to,
      calls: 0,
      events: 0,
      refused: 0,
    };
    this.crossings.set(key, crossing);
    this.crossingOf.set(call, crossing);
    if (isListener) {
      crossing.events++;

      return;
    }

    crossing.calls++;
    const { crossings } = this.runsOf(
      (request && this.askedBy.get(request)) ?? operation,
    );
    const waited = crossings.find((one) => one.from === from && one.to === to);
    if (waited) waited.calls++;
    else crossings.push({ from, to, calls: 1 });
  }

  private runsOf(operation: string): OperationRuns {
    const known = this.runs.get(operation) ?? { operation, runs: 0, crossings: [] };
    this.runs.set(operation, known);

    return known;
  }
}
