import { entity, oneOf, primary } from '@fougere/schema';

export default class Product extends entity({
  id: primary(),
  status: oneOf('on', 'off'),
}) {}
