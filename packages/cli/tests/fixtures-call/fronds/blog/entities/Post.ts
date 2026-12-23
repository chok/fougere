import { entity, list, number, oneOf, primary, text } from '@fougere/schema';

export default class Post extends entity({
  id: primary(),
  title: text(),
  viewCount: number({ default: 0 }),
  tags: list(oneOf('news', 'tech')),
}) {}
