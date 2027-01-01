import type { Facade, Repository } from '@fougere/core';
import type PostHandler from '../../blog/handlers/PostHandler.js';
import Comment from '../entities/Comment.js';

export class CreateComment extends Comment.pick('postId', 'author', 'text') {}

export default class CommentHandler {
  constructor(
    private comments: Repository<Comment>,
    private posts: Facade<PostHandler>,
  ) {}

  async create(input: CreateComment): Promise<Comment> {
    await this.posts.find(input.postId);

    return this.comments.create(input);
  }

  async list(postId: Comment['postId']): Promise<Comment[]> {
    return (await this.comments.list()).filter((comment) => comment.postId === postId);
  }
}
