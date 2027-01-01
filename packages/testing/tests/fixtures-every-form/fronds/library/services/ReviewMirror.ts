import { Mirror } from '@fougere/core';
import Review from '../entities/Review.js';

export default class ReviewMirror extends Mirror<Review> {
  async *pull(): AsyncIterable<Partial<Review>[]> {
    yield [];
  }
}
