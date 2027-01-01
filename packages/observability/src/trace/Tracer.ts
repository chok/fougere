import {
  ambient,
  CARRIES_LINE,
  FougereError,
  type AppMiddleware,
  type OperationContext,
} from '@fougere/core';
import type { FinishedSpan, SpanSink } from './FinishedSpan.js';
import type { SpanContext } from './SpanContext.js';
import { Step } from './Step.js';
import { Traceparent } from './Traceparent.js';
import type { TracingOptions } from './TracingOptions.js';

/** A statement as its producer describes it — never the values it was given. */
export interface Statement {
  /** What it read or wrote: the table, or the source when the statement names none. */
  subject: string;
  /** `select`, `insert`, `update`, `delete`. */
  verb: string;
  ms: number;
  failed: boolean;
}

/** One span per operation of an app, handed to each of its takers as it ends. */
export class Tracer {
  /** Whether a call finds the one it runs inside; without it, each starts a trace of its own. */
  static readonly findsParents = !ambient.degraded;

  /** Its own steps: two apps of one process see each other's, and each statement is one app's. */
  private readonly steps = new WeakSet<Step>();

  constructor(
    private readonly takers: readonly SpanSink[],
    private readonly options: TracingOptions = {},
  ) {}

  /** Handed to `app.within`: opens nothing while nobody takes a span. */
  readonly middleware: AppMiddleware = async (context, next) => {
    if (this.takers.length === 0 || CARRIES_LINE.has(context.address)) return next();

    const received = Traceparent.read(context.invocation?.trace);
    const around = Step.current;
    const parent = received ?? around;
    const step = new Step(this.isSampled(context, parent), context.frond, parent, around);
    this.steps.add(step);
    if (context.invocation)
      context.invocation = { ...context.invocation, trace: Traceparent.write(step) };
    const ending = {
      callerFrond:
        !received && around?.frond !== context.frond ? around?.frond : undefined,
      kind: 'operation',
      crossing: context.toAnotherProcess
        ? 'sent'
        : context.invocation?.fromAnotherProcess
          ? 'received'
          : undefined,
      address: context.address,
      operation: context.operation,
    } as const;

    return step.run(async () => {
      try {
        const answer = await next();
        this.hand(
          step.finish({ ...ending, outcome: 'ok', error: undefined, failure: undefined }),
        );

        return answer;
      } catch (thrown) {
        const error = FougereError.from(thrown);
        this.hand(
          step.finish(
            error.isRefusal()
              ? { ...ending, outcome: 'refused', error: error.code, failure: undefined }
              : {
                  ...ending,
                  outcome: 'error',
                  error: error.code === 'INTERNAL_ERROR' ? error.name : error.code,
                  failure: error.trackingId,
                  thrown: error,
                },
          ),
        );
        throw thrown;
      }
    });
  };

  /** A statement that ran under the operation in flight, which waited for it. */
  statement({ subject, verb, ms, failed }: Statement): void {
    const step = Step.current;
    if (this.takers.length === 0 || !step || !this.steps.has(step)) return;

    const span = step.statement(ms, {
      callerFrond: undefined,
      kind: 'statement',
      crossing: undefined,
      address: subject,
      operation: verb,
      outcome: failed ? 'error' : 'ok',
      error: failed ? 'STATEMENT_FAILED' : undefined,
      failure: undefined,
    });
    if (this.options.spanPerStatement) this.hand(span);
  }

  /** One that leaves the process always is; the rest follow the step they run inside, or are drawn. */
  private isSampled(
    { address, operation }: OperationContext,
    parent: SpanContext | undefined,
  ): boolean {
    const { sample = 1, hopsOf } = this.options;

    return (
      parent?.sampled ||
      (hopsOf?.(address, operation) ?? 0) > 0 ||
      (!parent && Math.random() < sample)
    );
  }

  private hand(span: FinishedSpan): void {
    for (const take of this.takers) {
      try {
        take(span);
      } catch {
        /* observing never refuses a call */
      }
    }
  }
}
