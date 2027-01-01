import { created, entity, text } from '@fougere/schema';

export default class BookLent extends entity({
  bookId: text(),
  reader: text(),
  at: created(),
}) {}
