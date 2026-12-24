/** Where a collector takes one signal; whatever goes wrong there is told, and never thrown. */
export class Endpoint {
  /** How long a collector has to answer, which is also what a process about to exit may wait for it. */
  private static readonly TIMEOUT_MS = 5_000;

  constructor(private readonly url: string, private readonly onError?: (error: unknown) => void) {}

  /** OTLP over HTTP: JSON in a plain POST, so no protobuf and no dependency. */
  async post(body: () => unknown): Promise<void> {
    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body()),
        signal: AbortSignal.timeout(Endpoint.TIMEOUT_MS),
      });
      if (!response.ok) this.tell(new Error(`${this.url} answered HTTP ${response.status}`));
    } catch (error) {
      this.tell(error);
    }
  }

  private tell(error: unknown): void {
    try {
      this.onError?.(error);
    } catch { /* what listens to a failure may not become one */ }
  }
}
