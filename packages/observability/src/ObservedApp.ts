import type { App, Logger, LogSink } from '@fougere/core';
import type { Exporter } from './export/Exporter.js';
import { Flushes } from './export/Flushes.js';
import { LogExporter } from './logs/LogExporter.js';
import { Metrics } from './metrics/Metrics.js';
import type { ObservabilityOptions } from './ObservabilityOptions.js';
import { OtlpExporter } from './otlp/OtlpExporter.js';
import type { SpanSink } from './trace/FinishedSpan.js';
import { statementsUnder } from './trace/statementsUnder.js';
import { Tracer } from './trace/Tracer.js';

/** One app as this package watches it, from its boot to its release. */
export class ObservedApp {
  private readonly takers: SpanSink[] = [];

  private readonly exporters: Pick<Exporter<unknown>, 'flush' | 'stop'>[] = [];

  /** What stops each thing that listens. */
  private readonly listening: (() => void)[] = [];

  constructor(private readonly app: App, private readonly options: ObservabilityOptions) {}

  async watch(): Promise<void> {
    const { onSpan, spanPerStatement, sample, bounds } = this.options;
    const tracer = new Tracer(this.takers, { spanPerStatement, sample, hopsOf: this.hops() });
    this.app.use(tracer.middleware);
    this.listening.push(await statementsUnder(tracer));
    this.warnWithoutParents();

    const metrics = new Metrics(this.app, bounds);
    metrics.serveTopology(this.app);
    this.takers.push(...(onSpan ? [onSpan] : []), metrics.sink);
    this.export(metrics);
  }

  /** Where each line this app logs goes. */
  log: LogSink = () => {};

  async release(): Promise<void> {
    for (const stop of this.listening) stop();
    this.log = () => {};
    await Promise.all(this.exporters.map((exporter) => exporter.stop()));
  }

  private export(metrics: Metrics): void {
    const { otlp, service = 'fougere', flushMs, onError } = this.options;
    if (!otlp) return;
    const base = otlp.replace(/\/$/, '');
    const spans = new OtlpExporter({ service, url: `${base}/v1/traces`, metrics, flushMs, onError });
    const logs = new LogExporter({ service, url: `${base}/v1/logs`, flushMs, onError });
    this.takers.push(spans.sink);
    this.log = logs.sink;
    this.exporters.push(spans, logs);
    this.listening.push(...this.exporters.map((exporter) => Flushes.add(() => exporter.flush())));
  }

  /** How many processes the work of each operation reaches, on whatever surface it is served. */
  private hops(): (address: string, operation: string) => number {
    const operations = this.app.fronds.flatMap(({ handlers }) => handlers.flatMap(({ address, surface }) =>
      [...this.app.operationsFor(address, surface) ?? []].map(([name, { reach }]) => [`${address}.${name}`, reach.hops] as const)));
    const hops = new Map(operations.toSorted(([, one], [, other]) => one - other));

    return (address, operation) => hops.get(`${address}.${operation}`) ?? 0;
  }

  private warnWithoutParents(): void {
    if (Tracer.findsParents) return;

    this.app.container.resolve<Logger>('Logger').child(this.options.service ?? 'fougere').warn(
      'This runtime has no async context, so calls inside this process start their own trace instead of joining '
      + "the caller's. Add \"nodejs_compat\" to compatibility_flags to fix it.",
    );
  }
}
