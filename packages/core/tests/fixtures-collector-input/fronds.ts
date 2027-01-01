import { Create } from '@fougere/schema';
import { Collect, frond } from '../../src/index.js';
import { op } from '../contract.js';
import CurrentUserCollector from './fronds/blog/services/CurrentUserCollector.js';
import Post from './fronds/blog/entities/Post.js';
import User from './fronds/blog/entities/User.js';
import PostHandler from './fronds/blog/handlers/PostHandler.js';

export default [
  frond('blog', {
    entities: [Post, User],
    collectors: [{ ctor: CurrentUserCollector, extends: [Collect, User] }],
    handlers: [
      {
        ctor: PostHandler,
        operations: {
          bodyFirst: op({
            params: { input: Create(Post), user: { type: User, optional: true } },
            input: Post,
          }),
          collectorFirst: op({
            params: { user: { type: User, optional: true }, input: Create(Post) },
            input: Post,
          }),
        },
      },
    ],
    operationsOverrides: {
      'post.bodyFirst': { kind: 'command' },
      'post.collectorFirst': { kind: 'command' },
    },
  }),
];
