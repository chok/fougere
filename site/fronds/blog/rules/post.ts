import { NotFoundError, ForbiddenError, ConflictError } from '@fougere/core';
import Post from '../entities/Post.js';
import PostRepository from '../services/PostRepository.js';
import User from '@fronds/user/entities/User.js';

// What every operation on a post checks before it writes. They take what they judge and hold
// nothing, which makes them words of the frond rather than a service — and keeps them out of
// the handler, where only public methods become operations.

export async function requireOwn(
  posts: PostRepository,
  id: string,
  author: User,
): Promise<Post> {
  const post = await posts.findById(id);
  if (!post) {
    throw new NotFoundError(`Post '${id}' not found`);
  }
  if (post.authorId !== author.id) {
    throw new ForbiddenError('Only the author can do that');
  }

  return post;
}

export async function requireFreeSlug(
  posts: PostRepository,
  slug: string,
  ownId: string | undefined,
): Promise<void> {
  const clash = await posts.findBySlug(slug);
  if (clash && clash.id !== ownId) {
    throw new ConflictError(`Slug '${slug}' is already taken`);
  }
}
