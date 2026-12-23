/** The app as an Express middleware — the form an Express app expects. */
import { sendNodeResponse } from 'srvx/node';
import { answer } from './answer.js';
import { useFougereApp } from './server/boot.js';
import { ExpressCall } from './server/ExpressCall.js';

type Next = (err?: unknown) => void;
export type ExpressMiddleware = (req: any, res: any, next: Next) => void;

/** Every door of the app; a request none answers goes on to the app's own routes. */
export function fougere(): ExpressMiddleware {
  return (req, res, next) => {
    const { request, state } = new ExpressCall(req, res);

    void (async () => {
      try {
        const response = await answer(await useFougereApp(), request, { state });
        if (!response) return next();
        await sendNodeResponse(res, response);
      } catch (err) {
        next(err);
      }
    })();
  };
}
