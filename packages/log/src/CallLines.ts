import { CARRIES_LINE, Failure, outcomeOf, type AppMiddleware, type Logger } from '@fougere/core';

type Context = Parameters<AppMiddleware>[0];

/** The two lines of one call, that it began and what it cost, under the frond that answers. */
class CallLine {
  private readonly start = performance.now();

  private readonly name: string;

  private readonly caller: string;

  private readonly log: Logger;

  constructor({ frond, handler, address, operation, invocation }: Context, logger: Logger) {
    this.log = frond ? logger.child(frond) : logger;
    this.name = `${handler ?? address}.${operation}`;
    this.caller = invocation?.caller ? ` ← ${invocation.caller}` : '';
  }

  began(): void {
    this.log.info(`${this.name}${this.caller}`);
  }

  answered(): void {
    this.log.info(`${this.name} ${this.cost}`);
  }

  failed(error: unknown): void {
    const { outcome, error: code } = outcomeOf(error);
    if (outcome === 'refused') this.log.info(`${this.name} refused ${code}: ${(error as Error).message} ${this.cost}`);
    else Failure.of(error).write(`${this.name} ${this.cost}`, error, (text, ...args) => this.log.error(text, ...args));
  }

  private get cost(): string {
    return `(${(performance.now() - this.start).toFixed(1)}ms)${this.caller}`;
  }
}

/** Two lines a call, that it began and what it cost, under the frond that answers. */
export function callLines(logger: Logger): AppMiddleware {
  return async (context, next) => {
    if (CARRIES_LINE.has(context.address)) return next();

    const line = new CallLine(context, logger);
    line.began();
    try {
      const answer = await next();
      line.answered();

      return answer;
    } catch (error) {
      line.failed(error);
      throw error;
    }
  };
}
