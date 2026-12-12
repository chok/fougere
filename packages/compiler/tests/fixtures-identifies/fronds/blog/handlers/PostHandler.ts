import type { Primary } from '@fougere/schema';
import Post from '../entities/Post.js';

export default class PostHandler {
  async publish(id: Primary<Post>): Promise<string> {
    return id;
  }

  async retitle(id: Post['id'], title: Post['title']): Promise<string> {
    return `${id} ${title}`;
  }

  async archive(id: string): Promise<string> {
    return id;
  }

  async search(title: string): Promise<string> {
    return title;
  }

  async merge(id: string[]): Promise<string> {
    return id.join();
  }
}
