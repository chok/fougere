import { Crud, NotFoundError, ConflictError } from '@fougere/core';
import Post from '../entities/Post.js';
import type PostCard from '../entities/PostCard.js';
import PostRepository from '../services/PostRepository.js';
import type { Primary } from '@fougere/schema';

export default class PostHandler extends Crud<Post> {
  constructor(private posts: PostRepository) {
    super(posts);
  }

  /** The draft→published transition. */
  async publish(id: Primary<Post>): Promise<Post> {
    const post = await this.posts.findById(id);
    if (!post) {
      throw new NotFoundError(`Post '${id}' not found`);
    }
    if (post.status === 'published') {
      throw new ConflictError('Already published');
    }

    return this.posts.update(id, { status: 'published' });
  }

  /** Only published posts, projected to the card. */
  async listPublished(): Promise<PostCard[]> {
    return this.posts.published();
  }
}
