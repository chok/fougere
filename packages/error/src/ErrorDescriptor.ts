const properties = {
  code: { type: 'string' },
  kind: { type: 'string' },
  message: { type: 'string' },
  address: { type: 'string' },
  operation: { type: 'string' },
  details: {},
  trackingId: { type: 'string', description: 'What the logs name it by.' },
} as const;

const required = ['code', 'message'] as const;

type Name = keyof typeof properties;
type RequiredName = (typeof required)[number];
type ValueOf<N extends Name> = (typeof properties)[N] extends { type: 'string' } ? string : unknown;

/** An error as it crosses a process or reaches a page, where its class does not. */
export type ErrorDescriptor =
  & { [N in RequiredName]: ValueOf<N> }
  & { [N in Exclude<Name, RequiredName>]?: ValueOf<N> };

/** The JSON Schema of an `ErrorDescriptor`. */
export const ErrorDescriptor = { type: 'object', properties, required } as const;
