import { Crud, NotFoundError, ConflictError } from '@fougere/core';
import Post from '../entities/Post.js';
import type { Primary } from '@fougere/schema';

export default class PostHandler extends Crud<Post> {
  async publish(id: Primary<Post>): Promise<Post> {
    const post = await this.findById(id);

    if (!post) {
      throw new NotFoundError('No such post');
    }

    if (post.status === 'published') {
      throw new ConflictError('Already published');
    }

    return this.repository.update(id, { status: 'published' });
  }
}
