import { BootError } from '@fougere/core';
import { pluralOf } from '@fougere/schema';
import type { OperationMeta } from './OperationMeta.js';

const claimed = new WeakMap<object, Map<string, string>>();

export function claimRootField(builder: object, fieldName: string, origin: string): void {
  let perField = claimed.get(builder);
  if (!perField) { perField = new Map(); claimed.set(builder, perField); }

  const first = perField.get(fieldName);
  if (first !== undefined && first !== origin) {
    const opName = origin.split('.').pop();
    const remedy = first.split('/')[0] === origin.split('/')[0]
      ? `Both are in the same frond, where \`operations:\` is keyed by op name and cannot `
        + `tell them apart — rename one of the methods.`
      : `Rename one of the methods, or name the field in the frond.config.ts of whichever `
        + `should yield:\n  operations: { ${opName}: { graphql: '…' } }`;
    throw new BootError({
      code: 'graphql-field-taken',
      subject: fieldName,
      message: `Two operations have the same GraphQL field \`${fieldName}\`:\n  ${first}\n  ${origin}\n${remedy}`,
    });
  }
  perField.set(fieldName, origin);
}

type OperationKind = 'query' | 'command';

const serving = new WeakMap<object, Set<OperationKind>>();

/** Notes that a schema serves an operation of this kind, so the root type of that kind has a field. */
export function serveKind(builder: object, kind: OperationKind): void {
  serving.set(builder, (serving.get(builder) ?? new Set()).add(kind));
}

/** Whether a schema serves one; GraphQL refuses a root type with no field. */
export function servesKind(builder: object, kind: OperationKind): boolean {
  return serving.get(builder)?.has(kind) === true;
}

/** The root field an operation answers to — what the frond stated, else what its name derives. */
export function rootFieldOf(opName: string, typeName: string, meta: Pick<OperationMeta, 'protocols'>): string {
  return meta.protocols?.graphql ?? graphqlFieldName(opName, typeName);
}

function graphqlFieldName(opName: string, entityName: string): string {
  const nameLower = entityName.charAt(0).toLowerCase() + entityName.slice(1);
  const namePlural = pluralOf(nameLower);

  switch (opName) {
    case 'list': return namePlural;
    case 'findById': return nameLower;
    case 'create':
    case 'update':
    case 'delete':
      return `${opName}${entityName}`;
    default:
      return opName;
  }
}
