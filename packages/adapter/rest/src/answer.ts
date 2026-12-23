import { BodyReader, FougereError, maxBodyBytes, type App } from '@fougere/core';
import { responseOf } from '@fougere/http';
import { describedAt } from './openapi/described.js';
import { refused, restDoor } from './door.js';
import { matchRoute, segmentsOf, tableOf } from './routes/RouteMatch.js';

/** A key repeated in the query is a list, `?tag=a&tag=b`. */
const one = (values: string[]): string | string[] => (values.length > 1 ? values : values[0]!);

/** What `HEAD` answers: the status and the headers of `GET`. */
function withoutBody(response: Response | undefined): Response | undefined {
  return response && new Response(null, { status: response.status, headers: response.headers });
}

/** What REST answers to the request — its description, then the route its path and method name — or `undefined`. */
export async function answer(app: App, request: Request, state: () => Promise<Record<string, unknown>>): Promise<Response | undefined> {
  if (request.method.toUpperCase() === 'HEAD') return withoutBody(await answer(app, new Request(request, { method: 'GET' }), state));

  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  const described = describedAt(app, method, url.pathname);
  if (described) return responseOf(described);

  let match;
  try {
    match = matchRoute(tableOf(app), method, segmentsOf(url.pathname));
  } catch (failure) {
    if (failure instanceof FougereError) return responseOf(refused(failure));
    throw failure;
  }
  if (!match) return undefined;

  if (match.kind === 'method-not-allowed') {
    return Response.json(
      { message: `Method ${method} not allowed on ${url.pathname} — try ${match.allow.join(', ')}`, allow: match.allow },
      { status: 405, headers: { allow: match.allow.join(', ') } },
    );
  }

  const { route, params } = match;

  return responseOf(await app.answer(restDoor(route), {
    operation: route.operationName,
    headers: request.headers,
    params,
    query: Object.fromEntries([...url.searchParams.keys()].map((key) => [key, one(url.searchParams.getAll(key))])),
    body: () => new BodyReader(maxBodyBytes()).jsonOf(request),
    state: await state(),
  }));
}
