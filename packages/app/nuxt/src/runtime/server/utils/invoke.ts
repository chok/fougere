/** The server dual of the couple — same designation (facade or class, then verb), same return, same errors. */
import { useEvent } from 'nitropack/runtime';
import { invokeOn, useFougereApp, type CallTarget, type Invoke } from '@fougere/app';
import type { InvocationContext } from '@fougere/core';
import { stateOfRequest } from '../stateOf.js';

type CallInput = Partial<InvocationContext>;

export const invoke: Invoke = async (
  target: CallTarget,
  opOrInput?: string | CallInput,
  input?: CallInput,
): Promise<never> =>
  invokeOn<never>(
    await useFougereApp(),
    target,
    opOrInput,
    input,
    stateOfRequest(useEvent),
  );
