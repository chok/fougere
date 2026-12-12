import { ErrorCode, FougereError, type Repository } from '@fougere/core';
import Post from '../entities/Post.js';
import type { Primary } from '@fougere/schema';

export class CreatePost extends Post.pick('title', 'body', 'authorId') {}

export default class PostHandler {
  constructor(private posts: Repository<Post>) {}

  async create(input: CreatePost): Promise<Post> {
    return this.posts.create(input);
  }

  async publish(id: Primary<Post>): Promise<Post> {
    const post = await this.posts.findById(id);
    if (!post) throw new FougereError({ code: ErrorCode.NOT_FOUND, message: `Post '${id}' not found` });
    if (post.status === 'published') throw new FougereError({ code: ErrorCode.CONFLICT, message: 'Already published' });

    return this.posts.update(id, { status: 'published', publishedAt: new Date() });
  }

  async find(id: Primary<Post>): Promise<Post> {
    const post = await this.posts.findById(id);
    if (!post || post.status !== 'published') throw new FougereError({ code: ErrorCode.NOT_FOUND, message: `Post '${id}' not found` });

    return post;
  }

  async list(): Promise<Post[]> {
    return (await this.posts.list()).filter((post) => post.status === 'published');
  }
}
