import type { Extension } from '@fougere/core';

/** A read left unanswered is tried once more; a write, never. */
export const retryReads = (): Extension => ({
  name: 'retryReads',
  up(app) {
    app.use(async (call, next) => {
      if (call.kind !== 'query') return next();
      try {
        return await next();
      } catch (error) {
        if ((error as { code?: string }).code !== 'GATEWAY_TIMEOUT') throw error;

        return next();
      }
    });
  },
});
