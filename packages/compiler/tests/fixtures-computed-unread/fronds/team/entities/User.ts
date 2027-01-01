import { entity, primary, text, writeOnly } from '@fougere/schema';

export default class User extends entity({
  id: primary(),
  name: text(),
  password: writeOnly(text()),
}) {}
