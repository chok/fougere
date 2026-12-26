import type { SchemaDescriptor } from '@fougere/schema';
import type { CardOp } from './CardOp.js';

/** What an app hosts — the wire projection of its scanned fronds. */
export interface IdentityCard {
  /** The card format it was written in, `major.minor`; absent reads as the format this version writes. */
  'x-fougere-card'?: string;
  fronds: {
    name: string;
    /** What the frond STORES — one schema per entity, under the entity's name. */
    entities: { name: string; schema: SchemaDescriptor }[];
    /** What the frond answers: one entry per address, each op with its own input and output. */
    facades: { name: string; ops: CardOp[] }[];
    /** The named surfaces it answers on, each with a card of its own; read by another process alone. */
    surfaces?: string[];
    /** The events this frond ANNOUNCES — one entry per `Emit<T>` its handlers inject. */
    events: { name: string; schema?: SchemaDescriptor }[];
  }[];
}

/** The card format this version writes and judges whole: a newer minor only adds words, which a reader sets aside. */
export const CARD_FORMAT = '1.0';
