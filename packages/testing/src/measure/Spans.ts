import type { App } from '@fougere/core';
import type { FinishedSpan } from '@fougere/observability';

/** The tracer a test puts in an app, once, and the calls it is measuring now. */
export class Spans {
  private static readonly byApp = new WeakMap<App, Promise<Spans>>();

  private readonly measured = new Set<FinishedSpan[]>();

  private constructor() {}

  static for(app: App): Promise<Spans> {
    const spans = Spans.byApp.get(app) ?? Spans.install(app);
    Spans.byApp.set(app, spans);

    return spans;
  }

  /** Every step that ended while `run` ran. */
  async during(run: () => Promise<unknown>): Promise<FinishedSpan[]> {
    const ended: FinishedSpan[] = [];
    this.measured.add(ended);

    try {
      await run();
    } finally {
      this.measured.delete(ended);
    }

    return ended;
  }

  private static async install(app: App): Promise<Spans> {
    const { statementsUnder, Tracer } =
      await import('@fougere/observability/tracing').catch(() => {
        throw new Error('[spansOf] needs @fougere/observability. Install it.');
      });
    const spans = new Spans();
    const tracer = new Tracer(
      [
        (span) => {
          for (const ended of spans.measured) ended.push(span);
        },
      ],
      { spanPerStatement: true },
    );
    app.within(tracer.middleware);
    await statementsUnder(tracer);

    return spans;
  }
}
