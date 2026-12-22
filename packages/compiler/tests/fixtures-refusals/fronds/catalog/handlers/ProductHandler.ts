import { NotFoundError } from '@fougere/core';

export default class ProductHandler {
  async find(id: string): Promise<{ id: string }> {
    if (id === '') throw new NotFoundError('no such product');

    return { id };
  }
}
