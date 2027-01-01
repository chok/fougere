import ReviewMirror from '../services/ReviewMirror.js';

/** Declared first, exported after. */
class ReviewHandler {
  constructor(private reviews: ReviewMirror) {}

  async count(): Promise<number> {
    return (await this.reviews.list()).length;
  }
}

export default ReviewHandler;
