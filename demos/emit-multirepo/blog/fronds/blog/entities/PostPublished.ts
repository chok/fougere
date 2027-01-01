import { created } from '@fougere/schema';
import Post from './Post.js';

/** The event this repository announces. Nothing here knows a search engine exists. */
export default class PostPublished extends Post.pick('id', 'title').extend({
  at: created(),
}) {}
