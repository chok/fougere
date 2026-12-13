import { ErrorCode, FougereError } from '@fougere/core';
import type Book from '../entities/Book.js';

export function refuseLent(book: Book | undefined): Book {
  if (!book) throw new FougereError({ code: ErrorCode.NOT_FOUND, message: 'no such book' });
  if (book.lent) throw new FougereError({ code: ErrorCode.CONFLICT, message: 'already lent' });

  return book;
}
