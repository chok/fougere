import { frond } from '../../src/index.js';
import { event, op, param } from '../contract.js';
import PostPublished from './fronds/blog/entities/PostPublished.js';
import ArchiveHandler from './fronds/blog/handlers/ArchiveHandler.js';
import PostHandler from './fronds/blog/handlers/PostHandler.js';
import IndexHandler from './fronds/index/handlers/IndexHandler.js';

export default [
  frond('blog', {
    entities: [PostPublished],
    handlers: [
      {
        ctor: ArchiveHandler,
        operations: {
          keep: op({
            args: [event('event', 'postPublished')],
            cardinality: 'none',
            description: 'Keep what went out.',
          }),
        },
      },
      {
        ctor: PostHandler,
        deps: ['Emit<PostPublished>'],
        operations: {
          publish: op({
            args: [param('id')],
            cardinality: 'one',
            description: 'Publish a draft, and say so.',
          }),
        },
      },
    ],
  }),
  frond('index', {
    handlers: [
      {
        ctor: IndexHandler,
        operations: {
          reindex: op({
            args: [event('event', 'postPublished')],
            cardinality: 'none',
            description: 'Re-index what was published.',
          }),
        },
      },
    ],
  }),
];
