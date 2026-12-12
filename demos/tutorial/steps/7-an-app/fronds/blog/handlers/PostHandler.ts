import { Crud, ErrorCode, FougereError, type Emit, type Repository } from '@fougere/core';
import Post from '../entities/Post.js';
import type PostPublished from '../entities/PostPublished.js';
import type { Primary } from '@fougere/schema';

export default class PostHandler extends Crud<Post> {
  constructor(rows: Repository<Post>, private published: Emit<PostPublished>) {
    super(rows);
  }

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

    const saved = await this.rows.update(id, { status: 'published' });

    await this.published({ id: post.id, title: post.title });

    return saved;
  }
}
