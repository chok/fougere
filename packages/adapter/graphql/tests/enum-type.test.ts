import SchemaBuilder from '@pothos/core';
import { describe, expect, it } from 'vitest';
import { entity, oneOf, primary, text, readOnly } from '@fougere/schema';
import { registerInput, registerType } from '../src/registerTypes.js';

/**
 * A bounded set IS a type.
 *
 * `oneOf('draft','published')` fed the form's `select` and the DDL's `CHECK` from the day it
 * was written; GraphQL alone fell through to `String`. So a schema explorer showed nothing of
 * the set, a generated client could not narrow the union, and only the runtime validator refused
 * a value outside it.
 */
class Post extends entity({
  id: primary(),
  title: text({ min: 1 }),
  // Server-owned: never accepted from a client, so it reaches the INPUT side through nothing.
  status: readOnly(oneOf('draft', 'published', { default: 'draft' })),
  // Client-writable, which is what makes it the one that proves input and output share a type.
  visibility: oneOf('public', 'private', { default: 'public' }),
}) {}

/** Values a GraphQL enum cannot spell — an identifier, never an arbitrary string. */
class Task extends entity({
  id: primary(),
  phase: oneOf('in-progress', 'done'),
}) {}

function typeMapOf(register: (builder: any) => void) {
  const builder = new SchemaBuilder({});
  builder.queryType({ fields: (t: any) => ({ ok: t.boolean({ resolve: () => true }) }) });
  register(builder);

  return builder.toSchema().getTypeMap();
}

/**
 * `instanceof GraphQLEnumType` is not available to us: `graphql` resolves as both ESM and CJS
 * in this workspace, so a type built through one copy fails the check from the other. What the
 * type IS shows in what it answers.
 */
function enumValueNames(type: unknown): string[] | undefined {
  const t = type as { getValues?: () => { name: string }[] } | undefined;

  return typeof t?.getValues === 'function' ? t.getValues().map((v) => v.name) : undefined;
}

describe('a bounded set becomes a GraphQL enum', () => {
  it('names the enum after the entity and carries its values', () => {
    const types = typeMapOf((b) => registerType(b, { name: 'Post', entity: Post }));

    expect(enumValueNames(types.PostStatusEnum)).toEqual(['draft', 'published']);
    expect((types.Post as any).getFields().status.type.toString()).toBe('PostStatusEnum');
  });

  /**
   * The input side is the same type, not a twin: a client must be able to hand back the
   * value a query just gave it, and a `String` input would refuse nothing.
   */
  it('shares one enum between the type and an input derived from it', () => {
    const types = typeMapOf((b) => {
      registerType(b, { name: 'Post', entity: Post });
      registerInput(b, { name: 'CreatePostInput', owner: 'Post', schema: Post.pick('title', 'visibility') });
    });

    expect(Object.keys(types).filter((n) => n.startsWith('PostVisibilityEnum'))).toEqual(['PostVisibilityEnum']);
    expect((types.CreatePostInput as any).getFields().visibility.type.toString()).toBe('PostVisibilityEnum');
    expect((types.Post as any).getFields().visibility.type.toString()).toBe('PostVisibilityEnum');
  });

  /**
   * `oneOf` is a JSON Schema keyword and accepts any string; a GraphQL enum value is an
   * identifier. A set that will not fit stays a String — the validator still refuses what is
   * not in it, so nothing is lost but the type.
   */
  it('leaves a set GraphQL cannot spell as a String', () => {
    const types = typeMapOf((b) => registerType(b, { name: 'Task', entity: Task }));

    expect(types.TaskPhase).toBeUndefined();
    expect((types.Task as any).getFields().phase.type.toString()).toBe('String');
  });

  it('names the enum after the type it belongs to, so two fronds declaring one entity name keep their own', () => {
    const BlogAuthor = class Author extends entity({ id: primary(), status: oneOf('guest', 'staff') }) {};
    const ShopAuthor = class Author extends entity({ id: primary(), status: oneOf('seller', 'buyer') }) {};
    const types = typeMapOf((b) => {
      registerType(b, { name: 'BlogAuthor', entity: BlogAuthor });
      registerType(b, { name: 'ShopAuthor', entity: ShopAuthor });
    });

    expect((types.BlogAuthor as any).getFields().status.type.toString()).toBe('BlogAuthorStatusEnum');
    expect((types.ShopAuthor as any).getFields().status.type.toString()).toBe('ShopAuthorStatusEnum');
    expect(enumValueNames(types.ShopAuthorStatusEnum)).toEqual(['buyer', 'seller']);
  });

  it('never takes the name of a type built beside it, an entity named after the field included', () => {
    class Order extends entity({ id: primary(), status: oneOf('open', 'closed'), list: oneOf('inbox', 'archive') }) {}
    class OrderStatus extends entity({ id: primary(), at: text() }) {}
    const types = typeMapOf((b) => {
      registerType(b, { name: 'Order', entity: Order });
      registerType(b, { name: 'OrderStatus', entity: OrderStatus });
      registerType(b, { name: 'OrderList', entity: OrderStatus });
    });

    expect(enumValueNames(types.OrderStatusEnum)).toEqual(['closed', 'open']);
    expect(enumValueNames(types.OrderListEnum)).toEqual(['archive', 'inbox']);
    expect(Object.keys((types.OrderStatus as any).getFields()).sort()).toEqual(['at', 'id']);
  });
});

