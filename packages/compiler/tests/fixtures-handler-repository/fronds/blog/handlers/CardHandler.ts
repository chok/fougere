import type { Repository } from '@fougere/core';
import type Latest from '../services/Latest.js';
import type { PostCard } from '../entities/Post.js';

/** Asks for the rows of a post read as a card, and extends nothing. */
export default class CardHandler {
  constructor(
    private cards: Repository<PostCard>,
    private latest: Latest<PostCard>,
  ) {}

  async findLatest(): Promise<PostCard | undefined> {
    return this.latest.first();
  }

  async list() {
    return this.cards.list();
  }
}
