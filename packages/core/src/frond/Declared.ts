import type { Entity } from '@fougere/schema';
import type { AbstractCtor } from '../Ctor.js';
import type { DeclaredSubject } from './DeclaredSubject.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';

/** A class on its own — a port, which is abstract, included — or a class with what it asks for. */
export type Declared = AbstractCtor
  | (Omit<DeclaredSubject, 'ctor'> & { ctor: AbstractCtor } & Partial<Pick<ProviderEntry, 'name' | 'abstract' | 'implements' | 'answers' | 'refuses' | 'collecting'>> & Seating);

/**
 * What a class built on `Collect<…>` or `Present<…>` is about, which TypeScript erases.
 * Ex: `collects: User`.
 */
export interface Seating {
  /** What a `Collect<User>` collects — an entity, or a class a call builds (`Collect<Ability>`). */
  collects?: abstract new (...args: never[]) => unknown;
  /** What a `Present<Post>` presents. */
  presents?: Entity;
}
