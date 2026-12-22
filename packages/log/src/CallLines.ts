import { CARRIES_LINE, Failure, outcomeOf, type AppMiddleware, type Logger } from '@fougere/core';

/** Two lines a call, that it began and what it cost, under the frond that answers. */
export function callLines(logger: Logger): AppMiddleware {
  return async (context, next) => {
    if (CARRIES_LINE.has(context.address)) return next();

    const log = context.frond ? logger.child(context.frond) : logger;
    const call = `${context.handler ?? context.address}.${context.operation}`;
    const from = context.invocation?.caller ? ` ← ${context.invocation.caller}` : '';
    const start = performance.now();
    const cost = () => `(${(performance.now() - start).toFixed(1)}ms)`;

    log.info(`${call}${from}`);
    try {
      const result = await next();
      log.info(`${call} ${cost()}${from}`);

      return result;
    } catch (error) {
      const ended = outcomeOf(error);
      if (ended.outcome === 'refused') log.info(`${call} refused ${ended.error}: ${(error as Error).message} ${cost()}${from}`);
      else Failure.of(error).write(`${call} ${cost()}${from}`, error, (text, ...args) => log.error(text, ...args));
      throw error;
    }
  };
}
