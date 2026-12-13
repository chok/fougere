import { FieldSet, type Entity, type SchemaView } from '@fougere/schema';
import type { OperationContract } from '../wire/OperationContract.js';
import type { BindingPlan } from '../wire/binding.js';
import type { Param } from '../wire/Param.js';
import type { DeclaredOperation } from './DeclaredOperation.js';

type Argument = BindingPlan[number];

type Stated = { deps?: string[]; operations?: Record<string, OperationContract | DeclaredOperation>; surface?: string };

type Viewed = SchemaView & { name: string; partial(): SchemaView; derivation?: { anchor: { name: string } }; anchored?: boolean };

/**
 * A handler built on `Crud<E>`, stated for a `fronds.ts` written by hand: the repository it asks for, and the five it serves.
 * Ex: `handlers: [crud(PostHandler, Post)]`.
 *
 * Documented: [handlers](https://fougere.dev/docs/concepts/handler).
 */
export function crud<C>(ctor: C, entity: Viewed, stated: Stated = {}) {
  const name = entity.name;
  const view = entity.derivation && !entity.anchored ? entity : undefined;
  const primary = FieldSet.of(entity.getFields()).primary ?? 'id';
  const id: Argument = { name: 'id', source: { kind: 'param', name: 'id', field: { entity: name, name: primary }, identifies: name }, optional: false };
  const idType: Param = { name: 'id', type: { raw: `Primary<${name}>`, name: 'string', field: { entity: name, name: primary }, identifies: name } };
  const body: Argument = { name: 'input', source: { kind: 'input' }, optional: false };
  const returns = (raw: string, named: string, nullable = false) => ({ raw, name: named, ...(nullable ? { nullable } : {}) });

  return {
    ...(stated.surface ? { surface: stated.surface } : {}),
    ...(view ? { view: view as unknown as Entity } : {}),
    ctor,
    deps: [`Repository<${view?.derivation?.anchor.name ?? name}>`, ...(stated.deps ?? [])],
    operations: {
      list: {
        output: entity, cardinality: 'page', binding: [{ name: 'options', source: { kind: 'query' }, optional: true }],
        signature: { name: 'list', returnType: returns(`ListResult<${name}>`, 'ListResult'), params: [{ name: 'options', type: { raw: 'ListOptions', name: 'ListOptions' }, optional: true }] },
      },
      findById: {
        output: entity, cardinality: 'maybe', binding: [id],
        signature: { name: 'findById', returnType: returns(`${name} | undefined`, name, true), params: [idType] },
      },
      create: {
        input: entity, output: entity, cardinality: 'one', binding: [body],
        signature: { name: 'create', returnType: returns(name, name), params: [{ name: 'input', type: { raw: `Create<${name}>`, name, sent: true } }] },
      },
      update: {
        input: entity.partial(), output: entity, cardinality: 'one', binding: [id, body],
        signature: { name: 'update', returnType: returns(name, name), params: [idType, { name: 'input', type: { raw: `Update<${name}>`, name, sent: true } }] },
      },
      delete: {
        cardinality: 'none', binding: [id],
        signature: { name: 'delete', returnType: returns('boolean', 'boolean'), params: [idType] },
      },
      ...stated.operations,
    } as Record<string, OperationContract | DeclaredOperation>,
  };
}
