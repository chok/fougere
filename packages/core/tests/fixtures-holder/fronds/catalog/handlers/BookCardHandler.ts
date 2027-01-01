import type { Repository } from '../../../../../src/index.js';
import type BookCard from '../entities/BookCard.js';
import type FileStorage from '../services/FileStorage.js';

/** The facade asks for the repository, like every facade. */
export default class BookCardHandler {
  constructor(
    private cards: Repository<BookCard>,
    private files: FileStorage,
  ) {}

  async list() {
    return this.cards.list();
  }

  /** Find where a card's file sits. */
  async findPath(name: string) {
    return this.files.path(name);
  }
}
