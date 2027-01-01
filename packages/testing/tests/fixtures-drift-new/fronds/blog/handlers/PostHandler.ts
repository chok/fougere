import { Crud, type Emit, type Repository } from '@fougere/core';
import Post from '../entities/Post.js';
import PostPublished from '../entities/PostPublished.js';

export default class PostHandler extends Crud<Post> {
  constructor(repo: Repository<Post>, _published: Emit<PostPublished>) {
    super(repo);
  }
}
