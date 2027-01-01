import { email, entity, primary, text } from '@fougere/schema';

export default class Member extends entity({
  id: primary(),
  email: email(),
  name: text({ max: 10 }),
}) {}
