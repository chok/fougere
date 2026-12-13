import type { TypeNode } from '@fougere/schema';

export interface InvocationContext {
  params: Record<string, unknown>;
  query: Record<string, unknown>;
  input: unknown;
  /** The handler's own arguments, written by code that called its facade. */
  args?: readonly unknown[];
  state: Record<string, unknown>;
  trace?: string;
  identity?: string;
  caller?: string;
  /** Epoch milliseconds before which this call is not to run. */
  runAt?: number;
  /** Written by the receiver of a call from another process, whose state was judged where it entered. */
  fromAnotherProcess?: true;
}

/** `InvocationContext` as a value, in a `fronds.ts` written by hand. */
export const InvocationContext: TypeNode = { of: 'InvocationContext', args: [] };
