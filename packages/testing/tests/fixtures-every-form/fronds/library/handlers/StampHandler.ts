import type { Pipe } from '@fougere/core';
import BookLent from '../entities/BookLent.js';

export default class StampHandler {
  async stamp(fact: Pipe<BookLent>): Promise<BookLent> { return fact; }
}
