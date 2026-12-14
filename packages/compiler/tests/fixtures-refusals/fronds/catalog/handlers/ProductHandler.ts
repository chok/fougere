import { FougereError, ErrorCode } from '@fougere/core';

export default class ProductHandler {
  async find(id: string): Promise<{ id: string }> {
    if (id === '') throw new FougereError({ code: ErrorCode.NOT_FOUND, message: 'no such product' });

    return { id };
  }
}
