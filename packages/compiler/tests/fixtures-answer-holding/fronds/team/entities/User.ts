import { entity, primary, readOnly, text, writeOnly } from '@fougere/schema';

export default class User extends entity({
  id: primary(),
  name: text(),
  password: writeOnly(text()),
  since: readOnly(text()),
}) {}

export class UserCard extends User.pick('id', 'name') {}
