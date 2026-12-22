/**
 * The contract of an operation, written the way the scan would derive it — for the fronds a test
 * states with `frond()` rather than scans. Core is tested on what it consumes; what the scan
 * produces is the compiler's to test.
 */
import type { OperationContract } from '../src/wire/OperationContract.js';
import type { BindingPlan } from '../src/wire/binding.js';
import type { DeclaredParams } from '../src/wire/DeclaredType.js';
import { WrittenOperation } from '../src/frond/WrittenOperation.js';

const contractOf = (...args: ConstructorParameters<typeof WrittenOperation>) => new WrittenOperation(...args).contract();

type Argument = BindingPlan[number];

const argument = (name: string, source: Argument['source'], optional = false): Argument => ({ name, source, optional });

/** A primitive read off the path or the query — `findById(id: string)`. */
export const param = (name: string, options: { type?: 'number' | 'boolean'; optional?: boolean } = {}): Argument =>
  argument(name, { kind: 'param', name, ...(options.type ? { shape: { type: options.type } } : {}) }, options.optional);

/** The request input, judged against the contract's `input`. */
export const input = (name = 'input'): Argument => argument(name, { kind: 'input' });

/** What a collector answers for — `user?: User` is `collected('user', 'user', { optional: true })`. */
export const collected = (name: string, typeName: string, options: { optional?: boolean } = {}): Argument =>
  argument(name, { kind: 'collector', typeName }, options.optional);

/** A fact this operation subscribes to — `Fact<PostPublished>`. */
export const fact = (name: string, factName: string): Argument => argument(name, { kind: 'fact', factName });

/** A fact this operation finishes — `Pipe<PostPublished>`. */
export const pipe = (name: string, factName: string): Argument => argument(name, { kind: 'pipe', factName });

/** The invocation itself — `ctx: InvocationContext`. */
export const context = (name = 'ctx'): Argument => argument(name, { kind: 'value', type: 'InvocationContext' });

/**
 * One operation: what it takes, in order — as `args`, the binding itself, or as `params`, the types
 * of its signature — and what the contract states beside it.
 */
export function op(
  contract: Omit<OperationContract, 'binding' | 'signature'> & { args?: Argument[]; params?: DeclaredParams } = {},
): OperationContract {
  const { args = [], params, ...rest } = contract;

  return params ? { ...contractOf('', { params, ...(rest.input ? { input: rest.input } : {}) }), ...rest } : { ...rest, binding: args };
}

/** The caller's kept state — `state: State`. */
export const kept = (name = 'state'): Argument => argument(name, { kind: 'value', type: 'State' });

export { crud } from '../src/frond/crud.js';
