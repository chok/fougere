import { email, entity, primary } from '@fougere/schema';

export default class Customer extends entity({
  id: primary(),
  email: email(),
}) {}
