import { NotFoundError, ConflictError } from '@fougere/core';
import type Book from '../entities/Book.js';

export function refuseLent(book: Book | undefined): Book {
  if (!book) throw new NotFoundError('no such book');
  if (book.lent) throw new ConflictError('already lent');

  return book;
}
