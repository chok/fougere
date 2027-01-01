import type { Present } from '@fougere/core';
import Book from '../entities/Book.js';

export default class ShoutedBook implements Partial<Present<Book>> {
  constructor(private inner: Present<Book>) {}

  shouted(books: Book[]): string[] {
    return books.map((book) => book.title.toUpperCase());
  }
}
