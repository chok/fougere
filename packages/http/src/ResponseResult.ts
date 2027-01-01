export interface ResponseResult {
  status: number;
  data: unknown;
  headers?: Record<string, string | string[]>;
  /** Send data as raw body (not JSON-serialized). Use for HTML, XML, CSV, plain text, etc. */
  raw?: boolean;
}

/** What HTTP sends with no body. */
const WITHOUT_BODY = [204, 205, 304];

/** The Web `Response` a result is sent as — raw, empty where HTTP has no body, JSON otherwise. */
export function responseOf({
  status,
  data,
  headers: written = {},
  raw,
}: ResponseResult): Response {
  const headers = new Headers();
  for (const [name, value] of Object.entries(written)) {
    for (const one of Array.isArray(value) ? value : [value]) headers.append(name, one);
  }

  if (WITHOUT_BODY.includes(status)) return new Response(null, { status, headers });
  if (raw) return new Response(data as string, { status, headers });

  return Response.json(data ?? null, { status, headers });
}
