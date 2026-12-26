import { created } from '@fougere/schema';
import Post from './Post.js';

/** An event IS an entity: it has a shape, so it meets the same validator on both ends. */
export default class PostPublished extends Post.pick('id', 'title').extend({
  at: created(),
}) {}
