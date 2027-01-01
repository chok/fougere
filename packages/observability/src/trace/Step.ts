import { ambient } from '@fougere/core';
import type { FinishedSpan } from './FinishedSpan.js';
import type { SpanContext } from './SpanContext.js';
import { Traceparent } from './Traceparent.js';
import { Waiting } from './Waiting.js';

/** What a step is said to have been, once it is over. */
type Ending = Omit<
  FinishedSpan,
  keyof SpanContext | 'parentId' | 'frond' | 'startedAt' | 'ms' | 'selfMs' | 'statements'
>;

/** One operation while it runs: where it stands in its trace, and what it waits for. */
export class Step implements SpanContext {
  private static readonly slot = ambient.slot<Step>('span');

  /** How many are running in this process. */
  static active = 0;

  readonly traceId: string;

  readonly spanId = Traceparent.id(8);

  /** On both clocks: an instant to publish, and one to measure against. */
  readonly startedAt = Date.now();

  private readonly start = performance.now();

  private readonly waiting = new Waiting();

  private statements = 0;

  constructor(
    readonly sampled: boolean,
    readonly frond: string | undefined,
    private readonly parent: SpanContext | undefined,
    /** The step of this process it runs inside, which waits for it. */
    private readonly around: Step | undefined,
  ) {
    this.traceId = parent?.traceId ?? Traceparent.id(16);
  }

  /** The step running here and now, if any. */
  static get current(): Step | undefined {
    return Step.slot.current();
  }

  /** Runs `work` inside this step. */
  async run<Result>(work: () => Promise<Result>): Promise<Result> {
    Step.active += 1;
    try {
      return await Step.slot.within(this, work);
    } finally {
      Step.active -= 1;
    }
  }

  finish(ending: Ending): FinishedSpan {
    const end = performance.now();
    const ms = end - this.start;
    this.around?.waiting.add(this.start, end);

    return {
      traceId: this.traceId,
      spanId: this.spanId,
      sampled: this.sampled,
      parentId: this.parent?.spanId,
      frond: this.frond,
      startedAt: this.startedAt,
      ms,
      selfMs: Math.max(0, ms - this.waiting.ms),
      statements: this.statements,
      ...ending,
    };
  }

  /** A statement of `ms` that ended now, as a step of its own under this one. */
  statement(ms: number, ending: Ending): FinishedSpan {
    const end = performance.now();
    const start = Math.max(this.start, end - ms);
    this.waiting.add(start, end);
    this.statements += 1;

    return {
      traceId: this.traceId,
      spanId: Traceparent.id(8),
      sampled: this.sampled,
      parentId: this.spanId,
      frond: this.frond,
      startedAt: this.startedAt + start - this.start,
      ms,
      selfMs: ms,
      statements: 0,
      ...ending,
    };
  }
}
