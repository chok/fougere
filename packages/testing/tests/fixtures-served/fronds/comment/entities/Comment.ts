import { entity, primary, text } from '@fougere/schema';

export default class Comment extends entity({
  id: primary(),
  postId: text(),
  author: text({ min: 1, max: 60 }),
  text: text({ min: 1, max: 500 }),
}) {}
