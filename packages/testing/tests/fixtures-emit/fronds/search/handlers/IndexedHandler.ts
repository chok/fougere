import { Crud, type Event, type Repository } from '@fougere/core';
import Indexed from '../entities/Indexed.js';
import PostPublished from '../../blog/entities/PostPublished.js';

export default class IndexedHandler extends Crud<Indexed> {
  constructor(repo: Repository<Indexed>) {
    super(repo);
  }

  /** Indexes a post the moment it is published. Accepting the event IS the subscription. */
  async reindex(event: Event<PostPublished>): Promise<void> {
    await super.create({ postId: event.id, title: event.title });
  }
}
