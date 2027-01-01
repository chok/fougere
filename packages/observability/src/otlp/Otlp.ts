import type { Resource } from './Resource.js';

type Attribute = {
  key: string;
  value: { stringValue: string } | { intValue: string } | { doubleValue: number };
};

/** The words the three signals share in OTLP/JSON. */
export class Otlp {
  private static readonly SCOPE = { name: '@fougere/observability' };

  /** Those that have a value, a number as a number. */
  static attributes(
    values: Readonly<Record<string, string | number | undefined>>,
  ): Attribute[] {
    return Object.entries(values).flatMap(([key, value]) =>
      value === undefined ? [] : [{ key, value: Otlp.value(value) }],
    );
  }

  /** What was thrown, under the names OpenTelemetry gives it. */
  static exception(thrown: unknown): Attribute[] {
    const { name, message, stack } = (thrown ?? {}) as Partial<Error>;

    return Otlp.attributes({
      'exception.type': name ?? typeof thrown,
      'exception.message': message ?? String(thrown),
      'exception.stacktrace': stack,
    });
  }

  /** An instant in nanoseconds, which is what every signal is dated in. */
  static nanoseconds(ms: number): string {
    return String(Math.round(ms * 1e6));
  }

  /** `items` under who sends them. Ex: `document('Spans', shop, spans)` is `{ resourceSpans: … }`. */
  static document(
    signal: 'Spans' | 'Metrics' | 'Logs',
    { service, instance }: Resource,
    items: object,
  ): object {
    const resource = {
      attributes: Otlp.attributes({
        'service.name': service,
        'service.instance.id': instance,
      }),
    };

    return {
      [`resource${signal}`]: [
        { resource, [`scope${signal}`]: [{ scope: Otlp.SCOPE, ...items }] },
      ],
    };
  }

  private static value(value: string | number): Attribute['value'] {
    if (typeof value === 'string') return { stringValue: value };

    return Number.isInteger(value) ? { intValue: String(value) } : { doubleValue: value };
  }
}
