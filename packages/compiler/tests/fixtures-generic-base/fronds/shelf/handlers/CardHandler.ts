import { Archive } from '../lib/Archive.js';
import Book from '../entities/Book.js';

export class BookCard extends Book.pick('code', 'title') {}

export default class CardHandler extends Archive<BookCard> {}
