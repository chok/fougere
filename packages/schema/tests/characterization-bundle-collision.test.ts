import { describe as group, expect, it } from 'vitest';
import { Bundle, Role, entity, primary, ref, text } from '../src/index.js';

class Post extends entity({
  id: primary(),
  title: text(),
  body: text(),
  excerpt: text(),
}) {}

group('bundle registration collisions', () => {
  it('refuses two derivations registered under the same source key', () => {
    const first = Post.pick('id', 'title');
    const second = Post.omit('body');

    // Refusing protects both derivations from being silently replaced under their shared root key.
    expect(() => Bundle.fromSchemas([first, second])).toThrow(
      "Two schemas are registered as 'post' ('Post' and 'Post')",
    );
  });
});

group('two entities whose names differ by a capital', () => {
  class UserID extends entity({ code: primary(text()) }) {}
  class UserId extends entity({ id: primary() }) {}
  class Post extends entity({ id: primary(), owner: ref(UserID) }) {}

  it.each([[[UserID, UserId, Post]], [[UserId, UserID, Post]]])(
    'are told apart by a relation',
    (schemas) => {
      const { post } = Bundle.fromSchemas(schemas).toSchemas();
      expect(
        Object.keys(new Role(post!.getFields().owner!).relation!.to().getFields()),
      ).toEqual(['code']);
    },
  );
});
