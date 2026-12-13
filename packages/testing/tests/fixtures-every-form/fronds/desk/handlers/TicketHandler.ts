import { Repository, type Facade, type Fact } from '@fougere/core';
import BookLent from '@fronds/library/entities/BookLent.js';
import type BookHandler from '@fronds/library/handlers/BookHandler.js';
import type Recent from '../services/Recent.js';
import Ticket from '../entities/Ticket.js';

export default class TicketHandler {
  constructor(private tickets: Repository<Ticket>, private books: Facade<BookHandler>, private recent: Recent<Ticket>) {}

  async listRecent(): Promise<Ticket[]> { return this.recent.latest(5); }

  async lent(fact: Fact<BookLent>): Promise<void> { await this.tickets.create({ subject: fact.bookId }); }
  async about(id: Ticket['id']): Promise<Ticket | undefined> { await this.books.list(); return this.tickets.findById(id); }
}
