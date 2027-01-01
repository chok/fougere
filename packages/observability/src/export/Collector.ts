import type { Logger } from '@fougere/core';

type Environment = Readonly<Record<string, string | undefined>>;
type Signal = 'traces' | 'metrics' | 'logs';

/** Where the traces, the metrics and the logs of a process are sent, by the variables OpenTelemetry names. */
export class Collector {
  /** How long it has to answer, which is also what a process about to exit may wait for it. */
  private static readonly TIMEOUT_MS = 5_000;

  /** The one it answered last with, told once when it stops and once when it is back. */
  private isAnswering = true;

  constructor(
    readonly url: string,
    private readonly headers: Readonly<Record<string, string>>,
    private readonly log: Pick<Logger, 'info' | 'warn'>,
  ) {}

  /** `undefined` when the environment names none. */
  static in(
    {
      OTEL_EXPORTER_OTLP_ENDPOINT: url,
      OTEL_EXPORTER_OTLP_HEADERS: headers = '',
    }: Environment,
    log: Pick<Logger, 'info' | 'warn'>,
  ): Collector | undefined {
    return url
      ? new Collector(url.replace(/\/$/, ''), Collector.headersIn(headers), log)
      : undefined;
  }

  /** OTLP over HTTP: JSON in a plain POST, so no protobuf and no dependency. Never throws, since watching may not break a call. */
  async send(signal: Signal, document: () => object): Promise<void> {
    try {
      const response = await fetch(`${this.url}/v1/${signal}`, {
        method: 'POST',
        headers: { ...this.headers, 'content-type': 'application/json' },
        body: JSON.stringify(document()),
        signal: AbortSignal.timeout(Collector.TIMEOUT_MS),
      });
      if (response.ok) this.isBack();
      else
        this.isLost(
          `answered HTTP ${response.status}`,
          [401, 403].includes(response.status)
            ? 'OTEL_EXPORTER_OTLP_HEADERS'
            : 'OTEL_EXPORTER_OTLP_ENDPOINT',
        );
    } catch (failure) {
      this.isLost(
        `does not answer (${Collector.reasonOf(failure)})`,
        'OTEL_EXPORTER_OTLP_ENDPOINT',
      );
    }
  }

  private isLost(why: string, variable: string): void {
    if (this.isAnswering)
      this.log.warn(
        `${this.url} ${why}: traces, metrics and logs are lost until it does. Check ${variable}.`,
      );
    this.isAnswering = false;
  }

  private isBack(): void {
    if (!this.isAnswering) this.log.info(`${this.url} answers again.`);
    this.isAnswering = true;
  }

  /** `api-key=abc,tenant=shop`, each value percent-encoded, as OpenTelemetry writes them. */
  private static headersIn(text: string): Record<string, string> {
    const pairs = text
      .split(',')
      .map((pair) => pair.trim())
      .filter((pair) => pair.includes('='));

    return Object.fromEntries(
      pairs.map((pair) => {
        const equal = pair.indexOf('=');

        return [
          pair.slice(0, equal).trim(),
          decodeURIComponent(pair.slice(equal + 1).trim()),
        ];
      }),
    );
  }

  private static reasonOf(failure: unknown): string {
    const { message, cause } = (failure ?? {}) as {
      message?: string;
      cause?: { code?: string };
    };

    return cause?.code ?? message ?? String(failure);
  }
}
