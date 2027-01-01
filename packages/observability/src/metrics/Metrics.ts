import {
  TopologyDeclaration,
  type App,
  type Edge,
  type FrondPlacement,
  type TopologyReport,
} from '@fougere/core';
import type { FinishedSpan, SpanSink } from '../trace/FinishedSpan.js';
import { Step } from '../trace/Step.js';
import type { MetricsSnapshot } from './MetricsSnapshot.js';
import { OperationSeries } from './OperationSeries.js';

/** What the operations of a process measured, and which frond called which. */
export class Metrics {
  /** In seconds, as OpenTelemetry advises for a call. */
  private static readonly BOUNDS: readonly number[] = [
    0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10,
  ];

  /** Past this many, calls are counted together: a caller may invent names, and each would be kept. */
  private static readonly SERIES = 2000;

  private static readonly OVERFLOW = 'otel.metric.overflow';

  private readonly since = Date.now();

  private readonly series = new Map<string, OperationSeries>();

  private readonly edges = new Map<string, Edge>();

  /** The fronds a call reached, wherever they run. */
  private readonly reached = new Set<string>();

  /** `app` says which fronds run here. */
  constructor(
    private readonly app?: App,
    private readonly bounds: readonly number[] = Metrics.BOUNDS,
  ) {}

  /** Hand to `onSpan` — it reads the same span the tracer hands to an exporter. */
  readonly sink: SpanSink = (span) => {
    if (span.kind !== 'operation') return;
    this.seriesOf(span).observe(span);
    if (span.frond) this.reached.add(span.frond);
    this.countEdge(span);
  };

  /** What to publish now. */
  snapshot(): MetricsSnapshot {
    return {
      since: this.since,
      series: [...this.series.values()],
      active: Step.active,
      topology: this.topology(),
      edges: [...this.edges.values()],
    };
  }

  /** Serves the topology on `rpc.topology` to another process, and hands it to this one as `TopologyReport`. */
  serveTopology(app: App): void {
    const report = (): TopologyReport => {
      const { since, active, topology, edges } = this.snapshot();

      return {
        since,
        active,
        fronds: topology,
        edges,
        declared: TopologyDeclaration.read(app),
      };
    };
    app.serveRpc('topology', report);
    app.container.registerValue('TopologyReport', report);
  }

  private seriesOf(span: FinishedSpan): OperationSeries {
    const own = OperationSeries.keyOf(span);
    const isKept = this.series.has(own) || this.series.size < Metrics.SERIES;
    const key = isKept ? own : Metrics.OVERFLOW;
    const together = {
      frond: undefined,
      address: Metrics.OVERFLOW,
      operation: Metrics.OVERFLOW,
      crossing: undefined,
      outcome: 'ok',
      error: undefined,
    } as const;
    const series =
      this.series.get(key) ??
      new OperationSeries(
        isKept ? OperationSeries.dimensionsOf(span) : together,
        this.bounds,
      );
    this.series.set(key, series);

    return series;
  }

  private countEdge({ callerFrond: from, frond: to, outcome }: FinishedSpan): void {
    if (!from || !to) return;
    const key = JSON.stringify([from, to]);
    const edge = this.edges.get(key) ?? { from, to, count: 0, errors: 0 };
    edge.count += 1;
    if (outcome === 'error') edge.errors += 1;
    this.edges.set(key, edge);
  }

  /** The app's own fronds, and those a call reached elsewhere; what an extension brought serves the process, not the app. */
  private topology(): FrondPlacement[] {
    const here = (this.app?.fronds ?? []).filter(({ name }) => !this.app?.remotes[name]);
    const local = here.filter(({ fromExtension }) => !fromExtension);
    const names = new Set(here.map(({ name }) => name));

    return [
      ...local.map(({ name, entities, handlers }) => ({
        frond: name,
        placement: 'local' as const,
        entities: entities.length,
        facades: handlers.length,
      })),
      ...[...this.reached]
        .filter((name) => !names.has(name))
        .map((name) => ({
          frond: name,
          placement: 'remote' as const,
          entities: 0,
          facades: 0,
        })),
    ];
  }
}
