import type { Pipe } from '@fougere/core';
import BookLent from '../entities/BookLent.js';

export default class MaskHandler {
  async mask(fact: Pipe<BookLent>): Promise<BookLent> { return { ...fact, reader: '***' }; }
}
