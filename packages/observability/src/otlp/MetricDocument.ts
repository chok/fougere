import type { Histogram } from '../metrics/Histogram.js';
import type { MetricsSnapshot } from '../metrics/MetricsSnapshot.js';
import type { OperationSeries } from '../metrics/OperationSeries.js';
import { Otlp } from './Otlp.js';
import type { Resource } from './Resource.js';

type Attributes = Readonly<Record<string, string | undefined>>;

interface Points {
  dataPoints: readonly object[];
  aggregationTemporality?: number;
  isMonotonic?: boolean;
}

interface Metric {
  name: string;
  description: string;
  unit: string;
  histogram?: Points;
  sum?: Points;
  gauge?: Points;
}

/** One snapshot as OTLP writes metrics: cumulative, which is what Prometheus reads. */
export class MetricDocument {
  private static readonly CUMULATIVE = 2;

  private readonly now = Otlp.nanoseconds(Date.now());

  private readonly since: string;

  private constructor(private readonly snapshot: MetricsSnapshot) {
    this.since = Otlp.nanoseconds(snapshot.since);
  }

  static fromSnapshot(resource: Resource, snapshot: MetricsSnapshot): object {
    return Otlp.document('Metrics', resource, {
      metrics: new MetricDocument(snapshot).metrics(),
    });
  }

  /** Those that have a point: Prometheus answers 500 to an empty one, and drops the rest with it. */
  private metrics(): Metric[] {
    const { series, edges, topology, active } = this.snapshot;
    const crossed = edges.map((edge) => ({
      ...edge,
      attributes: { 'fougere.from': edge.from, 'fougere.to': edge.to },
    }));

    return [
      this.histogram(
        'fougere.operation.duration',
        'How long an operation took, by op and by verdict.',
        series,
        ({ duration }) => duration,
      ),
      this.histogram(
        'fougere.operation.self',
        'How long an operation took on its own, with what it waited for taken out.',
        series,
        ({ self }) => self,
      ),
      this.sum(
        'fougere.operation.statements',
        'Statements run under an operation. Against its count, statements per call.',
        '{statement}',
        series
          .filter(({ statements }) => statements > 0)
          .map((one) => ({
            attributes: MetricDocument.attributesOf(one),
            value: one.statements,
          })),
      ),
      this.gauge(
        'fougere.operations.active',
        'Operations running right now — the saturation signal.',
        '{call}',
        [{ attributes: {}, value: active }],
      ),
      this.gauge(
        'fougere.fronds',
        'Fronds this process discovered, and whether they run here.',
        '{frond}',
        topology.map(({ frond, placement }) => ({
          attributes: { 'fougere.frond': frond, 'fougere.placement': placement },
          value: 1,
        })),
      ),
      this.sum(
        'fougere.calls',
        'One frond calling another — the edges of the service graph.',
        '{call}',
        crossed.map(({ attributes, count }) => ({ attributes, value: count })),
      ),
      this.sum(
        'fougere.calls.failed',
        'Edges that failed; a refusal is an answer, and is not one.',
        '{call}',
        crossed.map(({ attributes, errors }) => ({ attributes, value: errors })),
      ),
      this.gauge(
        'fougere.frond.facades',
        'How many facades a frond serves — its surface, as scanned.',
        '{facade}',
        topology.map(({ frond, facades }) => ({
          attributes: { 'fougere.frond': frond },
          value: facades,
        })),
      ),
    ].filter(
      ({ histogram, sum, gauge }) => (histogram ?? sum ?? gauge)!.dataPoints.length > 0,
    );
  }

  private histogram(
    name: string,
    description: string,
    series: readonly OperationSeries[],
    read: (one: OperationSeries) => Histogram,
  ): Metric {
    const dataPoints = series.map((one) => {
      const { count, sum, buckets, bounds } = read(one);

      return {
        attributes: Otlp.attributes(MetricDocument.attributesOf(one)),
        startTimeUnixNano: this.since,
        timeUnixNano: this.now,
        count: String(count),
        sum,
        bucketCounts: buckets.map(String),
        explicitBounds: bounds,
      };
    });

    return {
      name,
      description,
      unit: 's',
      histogram: { aggregationTemporality: MetricDocument.CUMULATIVE, dataPoints },
    };
  }

  private sum(
    name: string,
    description: string,
    unit: string,
    points: readonly { attributes: Attributes; value: number }[],
  ): Metric {
    const dataPoints = points.map(({ attributes, value }) => ({
      attributes: Otlp.attributes(attributes),
      startTimeUnixNano: this.since,
      timeUnixNano: this.now,
      asInt: String(value),
    }));

    return {
      name,
      description,
      unit,
      sum: {
        aggregationTemporality: MetricDocument.CUMULATIVE,
        isMonotonic: true,
        dataPoints,
      },
    };
  }

  private gauge(
    name: string,
    description: string,
    unit: string,
    points: readonly { attributes: Attributes; value: number }[],
  ): Metric {
    const dataPoints = points.map(({ attributes, value }) => ({
      attributes: Otlp.attributes(attributes),
      timeUnixNano: this.now,
      asInt: String(value),
    }));

    return { name, description, unit, gauge: { dataPoints } };
  }

  private static attributesOf({
    dimensions: { frond, address, operation, crossing, outcome, error },
  }: OperationSeries): Attributes {
    return {
      'fougere.frond': frond,
      'fougere.address': address,
      'fougere.operation': operation,
      'fougere.crossing': crossing,
      'fougere.outcome': outcome,
      'fougere.error.code': error,
    };
  }
}
