import type { App, Logger, LogSink } from '@fougere/core';
import { Collector } from './export/Collector.js';
import type { Exporter } from './export/Exporter.js';
import { LogExporter } from './logs/LogExporter.js';
import { Metrics } from './metrics/Metrics.js';
import type { ObservabilityOptions } from './ObservabilityOptions.js';
import { Resource } from './otlp/Resource.js';
import { SpanExporter } from './otlp/SpanExporter.js';
import type { SpanSink } from './trace/FinishedSpan.js';
import { statementsUnder } from './trace/statementsUnder.js';
import { Tracer } from './trace/Tracer.js';

/** One app as this package watches it, from its boot to its release. */
export class ObservedApp {
  private readonly log: Logger;

  private readonly takers: SpanSink[] = [];

  private exporters: readonly Pick<Exporter<unknown>, 'stop'>[] = [];

  private stopStatements = () => {};

  /** Where each line this app logs goes. */
  line: LogSink = () => {};

  constructor(
    private readonly app: App,
    private readonly options: ObservabilityOptions,
  ) {
    this.log = app.container.resolve<Logger>('Logger').child('observability');
  }

  async watch(): Promise<void> {
    const { onSpan, spanPerStatement, sample, bounds } = this.options;
    const tracer = new Tracer(this.takers, {
      spanPerStatement,
      sample,
      hopsOf: this.hops(),
    });
    this.app.within(tracer.middleware);
    this.stopStatements = await statementsUnder(tracer);
    this.warnWithoutParents();

    const metrics = new Metrics(this.app, bounds);
    metrics.serveTopology(this.app);
    this.takers.push(...(onSpan ? [onSpan] : []), metrics.sink);
    this.send(metrics);
  }

  async release(): Promise<void> {
    this.stopStatements();
    this.line = () => {};
    await Promise.all(this.exporters.map((exporter) => exporter.stop()));
  }

  private send(metrics: Metrics): void {
    const environment = this.options.environment ?? globalThis.process?.env ?? {};
    const collector = Collector.in(environment, this.log);
    if (!collector) {
      this.log.info('nothing is sent: OTEL_EXPORTER_OTLP_ENDPOINT names no collector.');

      return;
    }

    const resource = new Resource(environment.OTEL_SERVICE_NAME ?? this.app.name);
    const spans = new SpanExporter(collector, resource, metrics);
    const logs = new LogExporter(collector, resource);
    this.takers.push(spans.sink);
    this.line = logs.sink;
    this.exporters = [spans, logs];
    this.log.info(
      `traces, metrics and logs are sent to ${collector.url} as '${resource.service}'.`,
    );
  }

  /** How many processes the work of each operation reaches, on whatever surface it is served. */
  private hops(): (address: string, operation: string) => number {
    const operations = this.app.fronds.flatMap(({ handlers }) =>
      handlers.flatMap(({ address, surface }) =>
        [...(this.app.operationsFor(address, surface) ?? [])].map(
          ([name, { reach }]) => [`${address}.${name}`, reach.hops] as const,
        ),
      ),
    );
    const hops = new Map(operations.toSorted(([, one], [, other]) => one - other));

    return (address, operation) => hops.get(`${address}.${operation}`) ?? 0;
  }

  private warnWithoutParents(): void {
    if (Tracer.findsParents) return;

    this.log.warn(
      'This runtime has no async context, so calls inside this process start their own trace instead of joining ' +
        'the caller\'s. Add "nodejs_compat" to compatibility_flags to fix it.',
    );
  }
}
