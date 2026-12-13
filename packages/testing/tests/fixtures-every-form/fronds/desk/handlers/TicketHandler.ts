import { Repository, type Facade, type Fact } from '@fougere/core';
import BookLent from '@fronds/library/entities/BookLent.js';
import type BookHandler from '@fronds/library/handlers/BookHandler.js';
import Ticket from '../entities/Ticket.js';

export default class TicketHandler {
  constructor(private tickets: Repository<Ticket>, private books: Facade<BookHandler>) {}

  async lent(fact: Fact<BookLent>): Promise<void> { await this.tickets.create({ subject: fact.bookId }); }
  async about(id: Ticket['id']): Promise<Ticket | undefined> { await this.books.list(); return this.tickets.findById(id); }
}
