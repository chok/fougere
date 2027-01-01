import { Present, type Repository } from '@fougere/core';
import Author from '../entities/Author.js';
import Book from '../entities/Book.js';
import Reader from '../entities/Reader.js';

export default class BookPresenter extends Present<Book> {
  constructor(private authors: Repository<Author>) {
    super();
  }

  length(books: Book[]): number[] {
    return books.map((book) => book.pages);
  }
  long(books: Book[]): boolean[] {
    return books.map((book) => book.pages > 300);
  }
  async author(books: Book[]): Promise<(string | undefined)[]> {
    const byId = await this.authors.findByKeys(books.map((book) => book.authorId));

    return books.map((book) => byId.get(book.authorId)?.name);
  }
  mine(books: Book[], reader?: Reader): string[] {
    return books.map(() => reader?.email ?? '');
  }
}
