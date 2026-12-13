import { Crud } from '@fougere/core';
import type { Primary } from '@fougere/schema';
import Post from '../entities/Post.js';

/** A handler built on Crud: it serves the five it inherits, and what it writes on top. */
export default class PostHandler extends Crud<Post> {
  /** Publish a draft. */
  async publish(id: Primary<Post>): Promise<Post> {
    return this.repository.update(id, { status: 'published' });
  }
}
