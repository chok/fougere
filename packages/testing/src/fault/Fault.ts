import {
  ErrorParser,
  type ErrorKind,
  type FougereError,
  type FrondCall,
  type Transport,
  ServiceUnavailableError,
} from '@fougere/core';

/** What happens to one operation on its way to another process, in place of the line that works. */
export type Fault = (call: FrondCall, answer: () => Promise<unknown>) => Promise<unknown>;

/** The process does not answer, the way the HTTP transport says it: `SERVICE_UNAVAILABLE`. */
export function down(): Fault {
  return async (call) => {
    throw new ServiceUnavailableError(
      `${call.address}.${call.op}: the process serving it is unreachable`,
      { address: call.address, operation: call.op },
    );
  };
}

/** The process answers, `ms` later. */
export function slow(ms: number): Fault {
  return async (_call, answer) => {
    await new Promise((resolve) => setTimeout(resolve, ms));

    return answer();
  };
}

/** The process does not answer `times` times, then answers. */
export function flaky(times: number): Fault {
  let failed = 0;
  const unreachable = down();

  return (call, answer) => (failed++ < times ? unreachable(call, answer) : answer());
}

/**
 * The process answers with a refusal: a kind by its code, or an error of your own.
 * Ex: `refused('FORBIDDEN')`, `refused(new SoldOut('No seat left'))`.
 */
export function refused(refusal: ErrorKind | FougereError): Fault {
  return async ({ address, op }) => {
    if (typeof refusal !== 'string')
      throw ErrorParser.parse({ ...refusal.toJSON(), address, operation: op });
    throw ErrorParser.parse({
      code: refusal,
      message: `${address}.${op} refused ${refusal}`,
      address,
      operation: op,
    });
  };
}

/**
 * The transport to another process, with a fault in front of the operations named `address.op`.
 * Ex: `faulty(transport, { 'price.total': down() })`.
 */
export function faulty(
  inner: Transport,
  faults: Readonly<Record<string, Fault>>,
): Transport {
  return (call, invocation) => {
    const fault = faults[`${call.address}.${call.op}`];

    return fault ? fault(call, () => inner(call, invocation)) : inner(call, invocation);
  };
}
