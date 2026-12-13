import Book from './Book.js';

export default class BookCard extends Book.pick('id', 'title') {}
