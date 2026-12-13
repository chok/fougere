import { Crud, ErrorCode, FougereError } from '@fougere/core';
import Post from '../entities/Post.js';
import type { Primary } from '@fougere/schema';

export default class PostHandler extends Crud<Post> {
  async publish(id: Primary<Post>): Promise<Post> {
    const post = await this.findById(id);

    if (!post) {
      throw new FougereError({
        code: ErrorCode.NOT_FOUND,
        message: 'No such post',
      });
    }

    if (post.status === 'published') {
      throw new FougereError({
        code: ErrorCode.CONFLICT,
        message: 'Already published',
      });
    }

    return this.repository.update(id, { status: 'published' });
  }
}
