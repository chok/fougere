import type { Event } from '@fougere/core';
import type PostPublished from '../../blog/entities/PostPublished.js';

/** A third frond, and the one that fails — on purpose. */
export default class DigestHandler {
  /** Queue a digest entry, badly. */
  async queue(event: Event<PostPublished>): Promise<void> {
    ((globalThis as any).__heard ??= []).push(`mail:${event.id}`);
    throw new Error('the mail server is down');
  }
}
