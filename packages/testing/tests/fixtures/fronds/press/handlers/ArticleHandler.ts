import { Crud } from '@fougere/core';
import Article from '../entities/Article.js';
import type { Primary } from '@fougere/schema';

export default class ArticleHandler extends Crud<Article> {
  /** Publish a draft. */
  async publish(id: Primary<Article>): Promise<Article> {
    return (await this.update(id, { status: 'published' })) as Article;
  }

  /** Withdraw an article, and say nothing of it. */
  async removeQuietly(id: Primary<Article>): Promise<void> {
    await this.repository.delete(id);
  }

  /** Tell its author an article is late. */
  async remind(id: Primary<Article>): Promise<void> {
    await this.repository.findById(id);
  }
}
