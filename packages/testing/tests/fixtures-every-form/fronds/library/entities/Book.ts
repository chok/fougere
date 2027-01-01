import {
  bool,
  created,
  entity,
  number,
  optional,
  primary,
  readOnly,
  ref,
  text,
  updated,
} from '@fougere/schema';
import Author from './Author.js';

export default class Book extends entity({
  id: primary(),
  title: text({ min: 1, max: 80, format: 'shelfmark' }),
  pages: number({ min: 1 }),
  lent: bool({ default: false }),
  note: optional(text()),
  rank: readOnly(number({ default: 0 })),
  authorId: ref(Author),
  createdAt: created(),
  updatedAt: updated(),
}) {}
