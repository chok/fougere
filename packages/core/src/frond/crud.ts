import { Create, Primary, Update, type SchemaView } from '@fougere/schema';
import type { OperationContract } from '../wire/OperationContract.js';
import type { Dependency } from '../wire/Dependency.js';
import { ListOptions } from '../storage/ListOptions.js';
import { ListResult } from '../storage/ListResult.js';
import type { AbstractCtor } from '../Ctor.js';
import { Crud } from '../prefab/Crud.js';
import type { DeclaredOperation } from './DeclaredOperation.js';

type Stated = {
  deps?: readonly Dependency[];
  operations?: Record<string, OperationContract | DeclaredOperation>;
  surface?: string;
};

type Viewed = AbstractCtor &
  SchemaView & {
    name: string;
    partial(): SchemaView;
    derivation?: { anchor: { name: string } };
    anchored?: boolean;
  };

/**
 * A handler built on `Crud<E>`, stated for a `fronds.ts` written by hand: the repository it asks for, and the five it serves.
 * Ex: `handlers: [crud(PostHandler, Post)]`.
 *
 * Documented: [handlers](https://fougere.dev/docs/concepts/handler).
 */
export function crud<C>(ctor: C, entity: Viewed, stated: Stated = {}) {
  const served: Record<string, DeclaredOperation> = {
    list: {
      params: { options: { type: ListOptions, optional: true } },
      output: ListResult(entity),
      description: 'The rows, a page at a time.',
    },
    findById: {
      params: { id: Primary(entity) },
      output: { type: entity, optional: true },
      description: 'The row of this key, nothing when there is none.',
    },
    create: {
      params: { input: Create(entity) },
      output: entity,
      description: 'Adds a row.',
    },
    update: {
      params: { id: Primary(entity), input: Update(entity) },
      output: entity,
      description: 'Changes the fields given and leaves the others.',
    },
    delete: {
      params: { id: Primary(entity) },
      output: 'boolean',
      description: 'Removes the row of this key, and says whether there was one.',
    },
  };

  return {
    ...(stated.surface ? { surface: stated.surface } : {}),
    ctor,
    extends: [Crud, entity] as const,
    deps: [
      ['Repository', entity],
      ...(stated.deps ?? []),
    ] satisfies readonly Dependency[],
    operations: { ...served, ...stated.operations },
  };
}
