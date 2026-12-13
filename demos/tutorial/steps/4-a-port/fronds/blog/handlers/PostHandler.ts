import { Crud, ErrorCode, FougereError, type Repository } from '@fougere/core';
import Post from '../entities/Post.js';
import Mailer from '../services/Mailer.js';
import type { Primary } from '@fougere/schema';

export default class PostHandler extends Crud<Post> {
  constructor(repository: Repository<Post>, private mailer: Mailer) {
    super(repository);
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

    const saved = await this.repository.update(id, { status: 'published' });

    await this.mailer.send(`Published: ${post.title}`);

    return saved;
  }
}
