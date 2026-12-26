/** What a host hands the REST door for one matched route — the body still to read, so the door reads it. */
export interface RestRequest {
  /** The op the route names — what a wrapper bound to a handler answers by a method of that name. */
  operation: string;
  headers: Headers;
  params: Record<string, string>;
  query: Record<string, unknown>;
  body: () => Promise<unknown>;
  state: Record<string, unknown>;
}
