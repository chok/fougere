import { entity, text } from '@fougere/schema';

export default class CanLend extends entity({ bookId: text() }) {}
