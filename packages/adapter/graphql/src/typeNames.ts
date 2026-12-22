import { BootError } from '@fougere/core';
import { upperFirst } from '@fougere/schema';

/**
 * The GraphQL type an entity or an address is projected as, its frond first.
 * Ex: `post` of `blog` is `BlogPost`.
 */
export function typeNameOf(frond: string, name: string): string {
  return `${upperFirst(frond)}${upperFirst(name)}`;
}

/**
 * The GraphQL type of what an operation answers when it is not an entity.
 * Ex: `post.digest` of `blog` is `BlogPostDigest`.
 */
export function answerTypeName(frond: string, address: string, operation: string): string {
  return `${typeNameOf(frond, address)}${upperFirst(operation)}`;
}

const claimed = new WeakMap<object, Map<string, string>>();

/**
 * Takes a GraphQL type name for what it is built from, refusing one another type already took.
 * Ex: the entity `OrderStatus` and the choices of `Order.status` are both `ShopOrderStatus`.
 */
export function claimTypeName(builder: object, name: string, origin: string): void {
  const names = claimed.get(builder) ?? new Map<string, string>();
  claimed.set(builder, names);
  const first = names.get(name);
  if (first !== undefined && first !== origin) {
    throw new BootError({ code: 'graphql-type-taken', subject: name, message: `Two GraphQL types would be named \`${name}\`: ${first} and ${origin}. Rename one of them.` });
  }
  names.set(name, origin);
}
