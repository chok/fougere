import { entity, primary, text, created } from '@fougere/schema';

export default class Book extends entity({
  code: primary({ generate: 'cuid2' }),
  title: text(),
  shelvedAt: created(),
}) {}
