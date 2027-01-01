import type { Answer, FougereOperations, HandlerOf } from '@fougere/core';

type Generated = keyof FougereOperations & string;

/** The operations this app serves, as `address.op`, or any string until a scan has said otherwise. */
export type Operation = [Generated] extends [never] ? string : Generated;

/** What the operation named `address.op` answers, or `unknown` when nothing describes it. */
export type Answered<Name extends string> = Name extends `${infer Address}.${infer Op}`
  ? Op extends keyof HandlerOf<Address>
    ? Answer<HandlerOf<Address>, Op>
    : unknown
  : unknown;
