import { Crud, type Emit } from '@fougere/core';
import type { Primary } from '@fougere/schema';
import Book from '../entities/Book.js';
import BookLent from '../entities/BookLent.js';
import CanLend from '../entities/CanLend.js';
import Reader from '../entities/Reader.js';
import Verdict from '../entities/Verdict.js';
import BookRepository from '../services/BookRepository.js';
import LoanRepository from '../services/LoanRepository.js';
import { refuseLent } from '../lib/refuseLent.js';

export default class BookHandler extends Crud<Book> {
  constructor(
    private books: BookRepository,
    private loans: LoanRepository,
    private lent: Emit<BookLent>,
    private mayLend: Emit<CanLend, Verdict>,
  ) {
    super(books);
  }

  /** Hands a book to the reader who calls. */
  async lend(id: Primary<Book>, reader: Reader): Promise<Book> {
    const book = refuseLent(await this.books.findById(id));
    await this.mayLend({ bookId: id });
    await this.loans.lend(id);
    await this.lent({ bookId: id, reader: reader.id });

    return book;
  }
}
