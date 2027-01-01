import { entity, json, optional, text } from '@fougere/schema';

/** An error as it crosses a process or reaches a page, where its class does not. */
export default class ErrorDescriptor extends entity({
  code: text(),
  kind: optional(text()),
  message: text(),
  address: optional(text()),
  operation: optional(text()),
  details: optional(json<Record<string, unknown>>()),
  trackingId: text({ description: 'What the logs name it by.' }),
}) {}
