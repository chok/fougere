import { Crud, type ListOptions } from '@fougere/core';
import type Post from '../entities/Post.js';

export default class PostHandler extends Crud<Post> {
  async page(options: ListOptions): Promise<string> {
    return `limit ${options.limit}`;
  }

  async read(limit: number): Promise<string> {
    return `${typeof limit} ${limit}`;
  }
}
