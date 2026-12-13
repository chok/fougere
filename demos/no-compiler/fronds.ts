import { Present, crud, frond } from '@fougere/core';
import Book from './fronds/library/entities/Book.ts';
import BookHandler from './fronds/library/handlers/BookHandler.ts';
import BookPresenter from './fronds/library/services/BookPresenter.ts';

export default [
  frond('library', {
    entities: [Book],
    handlers: [crud(BookHandler, Book)],
    presenters: [{ ctor: BookPresenter, extends: [Present, Book] }],
  }),
];
