import { Repository } from '@fougere/core';
import Card from '../entities/Card.js';
import type { RankedStorage } from '../storage.js';

/** Asks for a type of its own, which nothing in this project answers. */
export default class CardRepository extends Repository<Card> {
  constructor(private index: RankedStorage<Card>) {
    super(index);
  }

  ranked(query: string) {
    return this.index.search(query);
  }
}
