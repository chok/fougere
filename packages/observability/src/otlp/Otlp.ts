type Attribute = { key: string; value: { stringValue: string } | { intValue: string } };

/** The words the three signals share in OTLP/JSON. */
export class Otlp {
  private static readonly SCOPE = { name: '@fougere/observability' };

  /** Those that have a value, a number as a number. */
  static attributes(values: Readonly<Record<string, string | number | undefined>>): Attribute[] {
    return Object.entries(values).flatMap(([key, value]) =>
      (value === undefined ? [] : [{ key, value: typeof value === 'number' ? { intValue: String(value) } : { stringValue: value } }]));
  }

  /** An instant in nanoseconds, which is what every signal is dated in. */
  static nanoseconds(ms: number): string {
    return String(Math.round(ms * 1e6));
  }

  /** `items` under the service they belong to. Ex: `document('Spans', 'shop', spans)` is `{ resourceSpans: … }`. */
  static document<Items extends object>(signal: 'Spans' | 'Metrics' | 'Logs', service: string, items: Items) {
    return { [`resource${signal}`]: [{ resource: { attributes: Otlp.attributes({ 'service.name': service }) }, [`scope${signal}`]: [{ scope: Otlp.SCOPE, ...items }] }] };
  }
}
