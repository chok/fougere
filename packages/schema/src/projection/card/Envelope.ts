export const ENVELOPE = {
  'x-fougere-version': 1,
  'x-fougere-vendor': 'fougere',
} as const;

export type Envelope = typeof ENVELOPE;
