import { lowerFirst, upperFirst } from '@fougere/schema';
import { subjectKeyOf, subjectsOf } from './SubjectKey.js';

/** What an emitter injects; partial, because announcing fills the fact's `created()` fields. */
export type Emit<T, A = never> = (fact: Partial<T>) => Promise<A[]>;

/** The container key of an emission — `Emit<PostPublished>`, spelled as the type is written. */
export function emitKeyOf(fact: string): string {
  return subjectKeyOf('Emit', upperFirst(fact));
}

/**
 * The key of an emission that waits for its answers.
 * Ex: `Emit<CanBook, Verdict>`.
 */
export function awaitKeyOf(fact: string, answer: string): string {
  return subjectKeyOf('Emit', upperFirst(fact), upperFirst(answer));
}

/** The fact behind an emission key, or `undefined` when the key is not one. */
export function factOfEmitKey(key: string): string | undefined {
  const subjects = subjectsOf(key, 'Emit');

  return subjects?.length === 1 ? lowerFirst(subjects[0]!) : undefined;
}

/** The fact behind an awaited emission's key — two subjects, the second what each subscriber answers. */
export function factOfAwaitKey(key: string): string | undefined {
  const subjects = subjectsOf(key, 'Emit');

  return subjects?.length === 2 ? lowerFirst(subjects[0]!) : undefined;
}

/** Whether an op is called by an announcement, through a `Fact<T>` or a `Pipe<T>`. */
export function listens(op: { binding?: readonly { source: { kind: string } }[] }): boolean {
  return (op.binding ?? []).some(({ source }) => source.kind === 'fact' || source.kind === 'pipe');
}
