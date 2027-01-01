import { BodyReader, FougereError, BodyLimit, type App } from '@fougere/core';
import { responseOf } from '@fougere/http';
import { PublishedApi } from '../openapi/PublishedApi.js';
import { RouteAnswer } from '../route/RouteAnswer.js';
import { RouteTable, type RouteMatch } from '../route/RouteTable.js';
import { RestDoor } from './RestDoor.js';

type Match = Extract<RouteMatch, { kind: 'match' }>;
type StateReader = () => Promise<Record<string, unknown>>;

/** A request an app received, and what REST answers to it. */
export class HttpRequest {
  private readonly url: URL;
  private readonly method: string;

  constructor(
    private readonly app: App,
    private readonly request: Request,
    private readonly state: StateReader,
  ) {
    this.url = new URL(request.url);
    this.method = request.method.toUpperCase();
  }

  /** The description of the API, else the route its path and method name; nothing when the path is not REST's. */
  async answer(): Promise<Response | undefined> {
    if (this.method === 'HEAD') return this.answerHead();

    const published = new PublishedApi(this.app).at(this.method, this.url.pathname);
    if (published) return responseOf(published);

    try {
      const match = RouteTable.for(this.app).match(this.method, this.url.pathname);
      if (match === null) return undefined;

      return match.kind === 'match'
        ? await this.call(match)
        : this.refuseMethod(match.allow);
    } catch (failure) {
      if (failure instanceof FougereError)
        return responseOf(RouteAnswer.refusal(failure));
      throw failure;
    }
  }

  /** The status and the headers of `GET`, without its body. */
  private async answerHead(): Promise<Response | undefined> {
    const response = await new HttpRequest(
      this.app,
      new Request(this.request, { method: 'GET' }),
      this.state,
    ).answer();

    return (
      response &&
      new Response(null, { status: response.status, headers: response.headers })
    );
  }

  private async call({ route, params }: Match): Promise<Response> {
    return responseOf(
      await this.app.answer(new RestDoor(route), {
        operation: route.operationName,
        headers: this.request.headers,
        params,
        query: this.query,
        body: () => new BodyReader(BodyLimit.bytes).jsonOf(this.request),
        state: await this.state(),
      }),
    );
  }

  private refuseMethod(allow: string[]): Response {
    const message = `Method ${this.method} not allowed on ${this.url.pathname} — try ${allow.join(', ')}`;

    return Response.json(
      { message, allow },
      { status: 405, headers: { allow: allow.join(', ') } },
    );
  }

  /** A name repeated in the query is a list, `?tag=a&tag=b`. */
  private get query(): Record<string, string | string[]> {
    const { searchParams } = this.url;

    return Object.fromEntries(
      [...new Set(searchParams.keys())].map((name) => {
        const values = searchParams.getAll(name);

        return [name, values.length > 1 ? values : values[0]!];
      }),
    );
  }
}
