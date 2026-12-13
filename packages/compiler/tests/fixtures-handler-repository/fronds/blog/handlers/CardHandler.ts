import type { Repository } from '@fougere/core';
import type { PostCard } from '../entities/Post.js';

/** Asks for the rows of a post read as a card, and extends nothing. */
export default class CardHandler {
  constructor(private cards: Repository<PostCard>) {}

  async list() {
    return this.cards.list();
  }
}
