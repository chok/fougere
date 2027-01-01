import Book from './Book.js';

export default class BookLabel extends Book.pick('id', 'title').rename({
  title: 'label',
}) {}
