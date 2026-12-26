import type { Event } from '@fougere/core';
import type PostPublished from '../../blog/entities/PostPublished.js';

/** A subscriber in another frond. Accepting the event IS the subscription. */
export default class IndexHandler {
  /** Re-index what was published. */
  async reindex(event: Event<PostPublished>): Promise<void> {
    void event;
  }
}
