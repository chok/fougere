import { NotFoundError } from '@fougere/core';

export default class PostHandler {
  async publish(): Promise<string> {
    throw new NotFoundError('refused');
  }
}
