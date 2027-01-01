import {
  Crud,
  type Emit,
  type Repository,
  NotFoundError,
  ConflictError,
} from '@fougere/core';
import Post from '../entities/Post.js';
import type PostPublished from '../entities/PostPublished.js';
import type { Primary } from '@fougere/schema';

export default class PostHandler extends Crud<Post> {
  constructor(
    repository: Repository<Post>,
    private published: Emit<PostPublished>,
  ) {
    super(repository);
  }

  async publish(id: Primary<Post>): Promise<Post> {
    const post = await this.findById(id);

    if (!post) {
      throw new NotFoundError('No such post');
    }

    if (post.status === 'published') {
      throw new ConflictError('Already published');
    }

    const saved = await this.repository.update(id, { status: 'published' });

    await this.published({ id: post.id, title: post.title });

    return saved;
  }
}
